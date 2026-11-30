"use client"
import { db } from '@/config'
import { JsonForms } from '@/config/schema'
import { useUser } from '@clerk/nextjs'
import { and, eq } from 'drizzle-orm'
import { ArrowLeft, CheckCircle2, Copy, Share2, Speaker, SquareArrowOutUpRight } from 'lucide-react'
import { useRouter } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'
import FormUi from '../_components/FormUi'

import { toast } from "sonner"
import Controller from '../_components/Controller'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { RWebShare } from 'react-web-share'
import { extractJson } from '@/lib/utils'
import VoiceFormEditor from '../_components/VoiceFormEditor'

function EditForm({params}) {
    const {user}=useUser()
    const [jsonform,setJsonForm]=useState();
    const jsonformRef=useRef(null)
    const router=useRouter()
    const[record,setRecord]=useState([]);
    const[selectedTheme,setSelectedTheme]=useState('light')
    const [wasJustPublished, setWasJustPublished] = useState(false)
    const [publicUrl, setPublicUrl] = useState('')
    const [copied, setCopied] = useState(false)
    const [announcementLanguage, setAnnouncementLanguage] = useState('hinglish')
    const announcementRef = useRef(false)

    useEffect(()=>{
        if (user) {
            setWasJustPublished(new URLSearchParams(window.location.search).get('published') === '1')
            getData();
        }
    },[user])

    const getData=async()=>{
        const result=await db.select().from(JsonForms)
        .where(and(eq(JsonForms.id, params?.formid),eq(JsonForms.CreatedBy, user?.primaryEmailAddress.emailAddress)))

       if (!result?.[0]) {
         toast.error('Form not found.')
         return
       }
       setRecord(result[0])
       const { baseUrl } = await fetch('/api/public-base-url').then((response) => response.json())
       setPublicUrl(`${baseUrl || window.location.origin}/aiform/${result[0].id}`)
       setSelectedTheme(result[0].theme || 'light')
       const parsedForm = extractJson(result[0].jsonForm)
       jsonformRef.current = parsedForm
       setJsonForm(parsedForm)
    }
  const persistJsonForm = async (nextForm, message = 'Form updated.') => {
    if (!record?.id || !user?.primaryEmailAddress?.emailAddress) return false
    jsonformRef.current = nextForm
    setJsonForm(nextForm)
    try {
      await db.update(JsonForms)
        .set({ jsonForm: JSON.stringify(nextForm) })
        .where(and(eq(JsonForms.id, record.id), eq(JsonForms.CreatedBy, user.primaryEmailAddress.emailAddress)))
        .returning({ id: JsonForms.id })
      toast.success(message)
      return true
    } catch (error) {
      console.error('Could not save form changes:', error)
      toast.error('Could not save this change. Please try again.')
      return false
    }
  }

  const onFieldUpdate = (value, index) => {
    const currentForm = jsonformRef.current
    if (!currentForm?.formFields?.[index]) return
    const nextForm = {
      ...currentForm,
      formFields: currentForm.formFields.map((field, fieldIndex) => fieldIndex === index ? { ...field, ...value } : field),
    }
    persistJsonForm(nextForm)
  }

  const deleteField = (indexToDelete) => {
    const currentForm = jsonformRef.current
    if (!currentForm?.formFields) return
    const nextForm = { ...currentForm, formFields: currentForm.formFields.filter((_, index) => index !== indexToDelete) }
    persistJsonForm(nextForm, 'Question deleted.')
  }

  const findVoiceField = (target) => {
    const normalize = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]/g, '')
    const wanted = normalize(target)
    const fields = jsonformRef.current?.formFields || []
    const exact = fields.findIndex((field) => normalize(field.fieldLabel) === wanted || normalize(field.fieldName) === wanted)
    if (exact >= 0) return exact
    return fields.findIndex((field) => normalize(field.fieldLabel).includes(wanted) || normalize(field.fieldName).includes(wanted))
  }

  const applyVoiceCommand = async (command) => {
    const currentForm = jsonformRef.current
    if (!currentForm) {
      toast.error('The form is still loading. Try again in a moment.')
      return null
    }
    if (command.type === 'title' || command.type === 'subheading') {
      const property = command.type === 'title' ? 'formTitle' : 'formSubheading'
      await persistJsonForm({ ...currentForm, [property]: command.value }, 'Form text updated.')
      return `Updated the form ${command.type === 'title' ? 'title' : 'description'}.`
    }

    if (command.type === 'add-field') {
      const label = command.value.trim()
      if (!label) {
        toast.error('Say the question label after "called".')
        return null
      }
      const baseName = label.toLowerCase().replace(/[^a-z0-9]+(.)/g, (_, character) => character.toUpperCase()).replace(/[^a-z0-9]/g, '') || 'question'
      let fieldName = baseName
      let suffix = 2
      const currentFields = Array.isArray(currentForm.formFields) ? currentForm.formFields : []
      while (currentFields.some((field) => field.fieldName === fieldName)) fieldName = `${baseName}${suffix++}`
      const voiceType = command.fieldType
      const fieldType = voiceType === 'phone' ? 'tel'
        : voiceType === 'dropdown' || voiceType === 'select' ? 'select'
          : voiceType === 'long answer' || voiceType === 'paragraph' ? 'text'
            : voiceType === 'number' ? 'number' : voiceType
      const newField = {
        fieldName,
        fieldLabel: label,
        placeholder: `Enter ${label.toLowerCase()}`,
        fieldType,
        required: command.required,
        ...(fieldType === 'select' ? { options: ['Option 1', 'Option 2'] } : {}),
      }
      await persistJsonForm({ ...currentForm, formFields: [...currentFields, newField] }, `${label} added.`)
      return `Added ${label}${command.required ? ' as a required question' : ''}.`
    }

    const fieldIndex = findVoiceField(command.target)
    if (fieldIndex < 0) {
      toast.error(`I could not find a question matching "${command.target}".`)
      return null
    }
    const fields = [...(currentForm.formFields || [])]
    const targetField = fields[fieldIndex]

    if (command.type === 'required') {
      fields[fieldIndex] = { ...targetField, required: command.required }
      await persistJsonForm({ ...currentForm, formFields: fields }, `${targetField.fieldLabel} is now ${command.required ? 'required' : 'optional'}.`)
      return `${targetField.fieldLabel} is now ${command.required ? 'required' : 'optional'}.`
    }
    if (command.type === 'rename-field') {
      fields[fieldIndex] = { ...targetField, fieldLabel: command.value, placeholder: targetField.placeholder || `Enter ${command.value.toLowerCase()}` }
      await persistJsonForm({ ...currentForm, formFields: fields }, `Question renamed to ${command.value}.`)
      return `Renamed the question to ${command.value}.`
    }
    if (command.type === 'delete-field') {
      fields.splice(fieldIndex, 1)
      await persistJsonForm({ ...currentForm, formFields: fields }, `${targetField.fieldLabel} deleted.`)
      return `Deleted ${targetField.fieldLabel}.`
    }
    return 'I did not recognize that edit command.'
  }
  const updateValue=async(value,columnName)=>{
    const result=await db.update(JsonForms)
    .set({
      [columnName]:value
    }).where(and(eq(JsonForms.id,record.id),eq(JsonForms.CreatedBy,user?.primaryEmailAddress?.emailAddress)))
    .returning({id:JsonForms.id})
    toast('Updated!!!')


  }
  const handleThemeChange = (value) => {
    setSelectedTheme(value);
    updateValue(value, 'theme');
  };
  const copyPublicUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopied(true)
      toast.success('Application form link copied.')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Could not copy the link. Select and copy it manually.')
    }
  }
  const announcePublicUrl = () => {
    if (!publicUrl || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      toast.error('Spoken announcements are not supported in this browser.')
      return
    }
    window.speechSynthesis.cancel()
    const announcementText = announcementLanguage === 'hinglish'
      ? `Aapka admission form publish ho gaya hai aur applications receive karne ke liye ready hai. Public link hai: ${publicUrl}`
      : `Your admission form is published and ready to receive applications. The public link is ${publicUrl}`
    const announcement = new SpeechSynthesisUtterance(announcementText)
    announcement.lang = announcementLanguage === 'hinglish' ? 'en-IN' : 'en-US'
    window.speechSynthesis.speak(announcement)
  }
  useEffect(() => {
    if (!publicUrl || !jsonform?.formTitle || !wasJustPublished || announcementRef.current) return
    announcementRef.current = true
    announcePublicUrl()
  }, [publicUrl, jsonform?.formTitle, wasJustPublished])
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`Applications are now open for ${jsonform?.formTitle || 'our admission form'}: ${publicUrl}`)}`
  return (
    <div className='p-10'>
      <div className='flex justify-between items-center'>
        <h2 className='flex gap-2 items-center my-5 cursor-pointer hover:font-bold' onClick={()=>router.back()}>
            <ArrowLeft/>Back
            </h2> 
            <div className='flex gap-2'>
              <VoiceFormEditor onCommand={applyVoiceCommand} />
              <Link href={'/aiform/'+record?.id} target='_blank'>
              <Button className='flex gap-2'><SquareArrowOutUpRight className='h-5 w-5'/>Live Preview</Button>
              </Link>
              <RWebShare
        data={{
          text: jsonform?.formSubheading+" ,Build your Form in seconds",
          url: publicUrl,
          title: jsonform?.formTitle,
        }}
        onClick={() => console.log("shared successfully!")}
      >
      
      <Button className='flex gap-2 bg-blue-800'><Share2/>Share</Button>

      </RWebShare>
         
            </div>
            </div>
        {publicUrl && <section className='mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5' aria-live='polite'>
          <div className='flex items-start gap-3'>
            <CheckCircle2 className='mt-0.5 h-6 w-6 shrink-0 text-emerald-700' />
            <div className='min-w-0 flex-1'>
              <h2 className='font-semibold text-emerald-950'>{wasJustPublished ? 'Your admission form is published and ready to receive applications.' : 'Your admission form is live and ready to receive applications.'}</h2>
              <p className='mt-1 text-sm text-emerald-800'>Share this public link with applicants.</p>
              <div className='mt-3 flex flex-col gap-2 sm:flex-row'>
                <input aria-label='Public admission form URL' readOnly value={publicUrl} className='min-w-0 flex-1 rounded-md border border-emerald-200 bg-white px-3 py-2 text-sm text-slate-700' onFocus={(event) => event.target.select()} />
                <Button type='button' variant='outline' onClick={copyPublicUrl} className='gap-2 border-emerald-300 bg-white'><Copy className='h-4 w-4' />{copied ? 'Copied' : 'Copy link'}</Button>
                {wasJustPublished && <div className='flex gap-2'>
                  <select aria-label='Announcement language' value={announcementLanguage} onChange={(event) => setAnnouncementLanguage(event.target.value)} className='h-10 rounded-md border border-emerald-300 bg-white px-2 text-sm text-slate-700'>
                    <option value='hinglish'>Hinglish</option>
                    <option value='english'>English</option>
                  </select>
                  <Button type='button' variant='outline' onClick={announcePublicUrl} className='gap-2 border-emerald-300 bg-white'><Speaker className='h-4 w-4' />Hear link again</Button>
                </div>}
                <a href={whatsappUrl} target='_blank' rel='noreferrer' className='inline-flex h-10 items-center justify-center rounded-md bg-[#25D366] px-4 text-sm font-medium text-white hover:bg-[#1ebe5d]'>Share on WhatsApp</a>
              </div>
            </div>
          </div>
        </section>}
        <div className='grid grid-cols-1 md:grid-cols-3 gap-5'>
          <div className='p-5 border rounded-lg shadow-md'><Controller selectedTheme={handleThemeChange} setSignInEnable={(value)=>{updateValue(value,'enabledSignIn')}}
          
       /></div>
          <div className='md:col-span-2 border rounded-lg p-4 '>
            <p className='mb-3 text-sm text-slate-500'>Required questions are marked with <span className='font-semibold text-red-600'>*</span> and must be answered before a response can be submitted.</p>
            <FormUi jsonform={jsonform} formId={record?.id} onFieldUpdate={onFieldUpdate} deleteField={deleteField} selectedTheme={selectedTheme} />
          </div>
        </div>
        </div>
  )
}

export default EditForm

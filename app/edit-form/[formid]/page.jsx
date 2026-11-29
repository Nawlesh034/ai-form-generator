"use client"
import { db } from '@/config'
import { JsonForms } from '@/config/schema'
import { useUser } from '@clerk/nextjs'
import { and, eq } from 'drizzle-orm'
import { ArrowLeft, Share2, SquareArrowOutUpRight } from 'lucide-react'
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

    useEffect(()=>{
        if (user) {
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
          url: process.env.NEXT_PUBLIC_BASE_URL+"/aiform/"+record?.id,
          title: jsonform?.formTitle,
        }}
        onClick={() => console.log("shared successfully!")}
      >
      
      <Button className='flex gap-2 bg-blue-800'><Share2/>Share</Button>

      </RWebShare>
         
            </div>
            </div>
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

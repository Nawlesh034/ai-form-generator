"use client"

import { useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Checkbox } from '@/components/ui/checkbox'
import FieldEdit from './FieldEdit'
import { JsonForms, userResponse } from '@/config/schema'
import { db } from '@/config'
import moment from 'moment'
import { toast } from 'sonner'
import { eq } from 'drizzle-orm'
import { SignInButton, useUser } from '@clerk/nextjs'
import { Button } from '@/components/ui/button'

const hasAnswer = (value) => {
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'boolean') return value
  return value !== undefined && value !== null && String(value).trim() !== ''
}

function FormUi({ jsonform, selectedTheme, onFieldUpdate, deleteField, editable = true, formId, enableSignIn = false }) {
  const [formData, setFormData] = useState({})
  const [errors, setErrors] = useState({})
  const formRef = useRef(null)
  const { isSignedIn } = useUser()

  const setAnswer = (name, value) => {
    setFormData((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  const handleCheckboxChange = (name, option, checked) => {
    setFormData((current) => {
      const previous = Array.isArray(current[name]) ? current[name] : []
      const selected = previous.map((item) => typeof item === 'object' ? item.label : item)
      const next = checked
        ? [...new Set([...selected, option])]
        : selected.filter((item) => item !== option)
      return { ...current, [name]: next }
    })
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  const onFormSubmit = async (event) => {
    event.preventDefault()
    const fields = Array.isArray(jsonform?.formFields) ? jsonform.formFields : []
    const nextErrors = {}
    fields.forEach((field) => {
      if (field.required && !hasAnswer(formData[field.fieldName])) {
        nextErrors[field.fieldName] = 'This is a required question.'
      }
    })
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length) {
      const firstMissing = fields.find((field) => nextErrors[field.fieldName])
      document.getElementById(`field-${firstMissing.fieldName}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      toast.error('Please answer the required questions.')
      return
    }

    try {
      const formExists = await db.select().from(JsonForms).where(eq(JsonForms.id, Number(formId)))
      if (!formExists?.length) {
        toast.error('This form is no longer available.')
        return
      }

      const result = await db.insert(userResponse).values({
        jsonResponse: JSON.stringify(formData),
        CreatedAt: moment().format('DD/MM/yyyy'),
        refForm: Number(formId),
      })
      if (result) {
        formRef.current?.reset()
        setFormData({})
        toast.success('Response submitted successfully!')
      } else {
        toast.error('Could not submit your response. Please try again.')
      }
    } catch (error) {
      console.error('Form response submission failed:', error)
      toast.error('Could not submit your response. Please try again.')
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={onFormSubmit}
      noValidate
      className="w-full rounded-lg border p-5 md:w-[600px]"
      data-theme={selectedTheme || 'light'}
    >
      <h2 className="text-center text-2xl font-bold">{jsonform?.formTitle}</h2>
      <p className="mb-4 text-center text-sm text-gray-400">{jsonform?.formSubheading}</p>

      {Array.isArray(jsonform?.formFields) ? jsonform.formFields.map((field, index) => {
        const fieldId = `field-${field.fieldName}`
        const inputId = `input-${field.fieldName}`
        const errorId = `${fieldId}-error`
        const currentAnswer = formData[field.fieldName]
        const selectedOptions = Array.isArray(currentAnswer)
          ? currentAnswer.map((item) => typeof item === 'object' ? item.label : item)
          : []

        return (
          <div key={field.fieldName || index} id={fieldId} className="mb-3 scroll-m-6">
            <div className="rounded-md px-1 py-2">
              <Label htmlFor={inputId} className="mb-2 block text-sm text-gray-700">
                {field.fieldLabel}
                {field.required && <span className="ml-1 text-red-600" aria-label="required">*</span>}
              </Label>

              {field.fieldType === 'select' ? (
                <Select value={currentAnswer || ''} onValueChange={(value) => setAnswer(field.fieldName, value)}>
                  <SelectTrigger id={inputId} aria-invalid={Boolean(errors[field.fieldName])} aria-describedby={errors[field.fieldName] ? errorId : undefined}>
                    <SelectValue placeholder={field.placeholder || 'Select an option'} />
                  </SelectTrigger>
                  <SelectContent>
                    {(Array.isArray(field.options) ? field.options : []).map((option, optionIndex) => (
                      <SelectItem key={optionIndex} value={option}>{option}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : field.fieldType === 'radio' ? (
                <RadioGroup value={currentAnswer || ''} onValueChange={(value) => setAnswer(field.fieldName, value)} aria-describedby={errors[field.fieldName] ? errorId : undefined}>
                  {(Array.isArray(field.options) ? field.options : []).map((option, optionIndex) => (
                    <div key={optionIndex} className="flex items-center space-x-2">
                      <RadioGroupItem value={option} id={`${fieldId}-${optionIndex}`} />
                      <Label htmlFor={`${fieldId}-${optionIndex}`}>{option}</Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : field.fieldType === 'checkbox' ? (
                <div aria-describedby={errors[field.fieldName] ? errorId : undefined}>
                  {(Array.isArray(field.options) ? field.options : [field.fieldLabel]).map((option, optionIndex) => {
                    const optionId = `${fieldId}-${optionIndex}`
                    return (
                      <div key={optionIndex} className="flex items-center space-x-2 py-1">
                        <Checkbox id={optionId} checked={selectedOptions.includes(option)} onCheckedChange={(checked) => handleCheckboxChange(field.fieldName, option, checked === true)} />
                        <Label htmlFor={optionId}>{option}</Label>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <Input
                  id={inputId}
                  type={field.fieldType || 'text'}
                  name={field.fieldName}
                  {...(field.fieldType !== 'file' ? { value: currentAnswer || '' } : {})}
                  placeholder={field.placeholder}
                  aria-invalid={Boolean(errors[field.fieldName])}
                  aria-describedby={errors[field.fieldName] ? errorId : undefined}
                  onChange={(event) => setAnswer(field.fieldName, field.fieldType === 'file' ? event.target.files?.[0]?.name || '' : event.target.value)}
                />
              )}

              {errors[field.fieldName] && <p id={errorId} role="alert" className="mt-1 text-sm text-red-600">{errors[field.fieldName]}</p>}
            </div>
            {editable && <FieldEdit
              defaultValue={field}
              onUpdate={(value) => onFieldUpdate(value, index)}
              deleteField={() => deleteField(index)}
            />}
          </div>
        )
      }) : <p>No form data available</p>}

      {!enableSignIn || isSignedIn
        ? <Button className="btn btn-primary mt-3" type="submit">Submit</Button>
        : <SignInButton mode="modal"><Button type="button">Sign In Before Submit</Button></SignInButton>}
    </form>
  )
}

export default FormUi

"use Client"
import { Edit, Trash } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
  } from "@/components/ui/popover"
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import ConfirmDeleteDialog from '@/components/ConfirmDeleteDialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'


function FieldEdit({defaultValue,onUpdate,deleteField}) {
    const[label,setLabel]=useState(defaultValue?.fieldLabel)
    const[placeholder,setPlaceholder]=useState(defaultValue?.placeholder)
    const[required,setRequired]=useState(Boolean(defaultValue?.required))
    useEffect(() => {
      setLabel(defaultValue?.fieldLabel || '')
      setPlaceholder(defaultValue?.placeholder || '')
      setRequired(Boolean(defaultValue?.required))
    }, [defaultValue?.fieldLabel, defaultValue?.placeholder, defaultValue?.required])
  return (
    <div className='flex'><Popover>
    <PopoverTrigger><Edit/></PopoverTrigger>
    <PopoverContent><h2>Edit Fields</h2>
    <div>
        <label>
            Label Name
            <Input type='text' defaultValue={defaultValue.fieldLabel}
             onChange={(e)=>setLabel(e.target.value)}
            />
        </label>
    </div>
    <div>
        <label>
            Placeholder Name
            <Input type='text' defaultValue={defaultValue.placeholder} 
             onChange={(e)=>setPlaceholder(e.target.value)}
            />
        </label>
    </div>
    <div className='my-3 flex items-center gap-2'>
        <Checkbox id={`required-${defaultValue?.fieldName}`} checked={required} onCheckedChange={(checked)=>setRequired(checked === true)} />
        <Label htmlFor={`required-${defaultValue?.fieldName}`}>Required question</Label>
    </div>
    <div>
        <Button size='sm' onClick={()=>onUpdate({
            fieldLabel:label,
            placeholder:placeholder,
            required
        })}>
         Update
        </Button>
    </div>
    </PopoverContent>
  </Popover>


  <ConfirmDeleteDialog
    trigger={<Trash className='text-red-500'/>}
    description="This action cannot be undone. This will permanently delete this field from your form."
    onConfirm={()=>deleteField()}
  />
  </div>
  )
}

export default FieldEdit

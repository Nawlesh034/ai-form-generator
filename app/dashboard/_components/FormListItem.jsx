import { Button } from '@/components/ui/button'
import { Edit, Share2, Trash } from 'lucide-react'
import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import ConfirmDeleteDialog from '@/components/ConfirmDeleteDialog'
import { deleteMyForm } from '@/app/_actions/forms'
import { toast } from 'sonner'
import { RWebShare } from 'react-web-share'


export default function FormListItem({form,id,refreshData}) {
  const [publicBaseUrl, setPublicBaseUrl] = useState('')

  useEffect(() => {
    fetch('/api/public-base-url')
      .then((response) => response.json())
      .then((data) => setPublicBaseUrl(data.baseUrl || window.location.origin))
      .catch(() => setPublicBaseUrl(window.location.origin))
  }, [])
  const onDeleteForm=async()=>{

    try {
      const deleted=await deleteMyForm(id.id)
      if(deleted){
        toast("Form Deleted!!!")
        refreshData()
      } else {
        toast.error("Form not found.")
      }
    } catch (error) {
      console.error('Could not delete form:', error)
      toast.error("Could not delete form. Please try again.")
    }

  }
  return (
    <div className='border shadow-sm rounded-lg p-4'>
        <div className='flex justify-end'>
          <ConfirmDeleteDialog
            trigger={<Button variant="outline"><h2 className='text-red-400'><Trash/></h2></Button>}
            description="This action cannot be undone. This will permanently delete this form and its responses."
            onConfirm={()=>onDeleteForm()}
          />
        </div>
        <h2 className='text-lg text-black'>
          {form?.formTitle}
        </h2>
        <h2 className='text-sm text-gray-500'>{form?.formSubheading}</h2>
        <hr className='my-4'></hr>
        <div className='flex justify-between'>
        <RWebShare
        data={{
          text: form?.formSubheading+" ,Build your Form in seconds",
          url: `${publicBaseUrl || (typeof window !== 'undefined' ? window.location.origin : '')}/aiform/${id?.id}`,
          title: form?.formTitle,
        }}
        onClick={() => console.log("shared successfully!")}
      >
         <Button variant='outline' size='sm' className='flex gap-2'><Share2/></Button>

      </RWebShare>
         
          <Link href={'edit-form/'+id?.id}>
          <Button><Edit/></Button>
          </Link>

        </div>
    </div>
  )
}

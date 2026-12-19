"use client"
import FormUi from '@/app/edit-form/_components/FormUi'
import { getPublicForm } from '@/app/_actions/forms'
import Image from 'next/image'
import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import { extractJson } from '@/lib/utils'

function LiveAiForm({params}) {
    const [jsonform,setJsonForm]=useState();
    const[record,setRecord]=useState([]);

    useEffect(()=>{
       params && getFormData();
    },[])
    const getFormData=async()=>{
        try {
            const form=await getPublicForm(params?.formid)
            if(!form) return
            setRecord(form);
            setJsonForm(extractJson(form.jsonForm))
        } catch (error) {
            console.error('Error loading form:', error)
        }
    }
  return (
    <div className='p-10 flex justify-center items-center  h-screen text-black'><FormUi 
    jsonform={jsonform}
    selectedTheme={(record?.theme)}
    onFieldUpdate={()=>console.log()}
    deleteField={()=>console.log()}
    editable={false}
    formId={record.id}
    enableSignIn={record?.enabledSignIn}

    />
    <Link className='text-white bg-black flex gap-2 mx-2 my-4 rounded-md px-2 py-2 fixed bottom-5 left-5 cursor-pointer'
     href={process.env.NEXT_PUBLIC_BASE_URL}
    >
        <Image src={'/logo.svg'} width={50} height={50}/>
        <span>Create By Logo</span>
    </Link>
    </div>
    
  )
}

export default LiveAiForm
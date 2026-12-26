'use client';

import {useEffect, useState} from 'react';
import {GoogleAnalytics} from '@next/third-parties/google';

const id='G-LWC7XK46E6';
export default function AnalyticsChoice(){
    const [enabled,set]=useState(false);
    useEffect(()=>{
        function sync(){
            let allowed=false;
            try{allowed=localStorage.getItem('knobly-analytics')==='yes';}catch{}
            Object.assign(window,{['ga-disable-'+id]:!allowed});
            set(allowed);
        }
        sync();
        window.addEventListener('knobly-analytics',sync);
        window.addEventListener('storage',sync);
        return ()=>{
            window.removeEventListener('knobly-analytics',sync);
            window.removeEventListener('storage',sync);
        };
    },[]);
    return enabled?<GoogleAnalytics gaId={id}/>:null;
}
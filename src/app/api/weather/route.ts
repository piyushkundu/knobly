import { NextRequest, NextResponse } from 'next/server';

// Fixed forecasts never require a visitor location or an IP lookup.
const cities:Record<string,[number,number]>={
    'New Delhi':[28.6139,77.209], Baraut:[29.101,77.263], Baghpat:[28.944,77.218],
    Meerut:[28.984,77.706], Noida:[28.535,77.391], Lucknow:[26.847,80.946],
    Jaipur:[26.912,75.787], Mumbai:[19.076,72.878], Bengaluru:[12.972,77.595],
    Kolkata:[22.573,88.364], Chennai:[13.083,80.271], Hyderabad:[17.385,78.487]
};

export async function GET(req:NextRequest){
    const params=new URL(req.url).searchParams;
    const requested=params.get('city')||'';
    const city=Object.hasOwn(cities,requested)?requested:'New Delhi';
    return forecast(city,...cities[city]);
}

// Browser permission is requested only by the explicit Locate action.
// Keep coordinates out of request URLs, logs and shared caches.
export async function POST(req:NextRequest){
    const body=await req.json().catch(()=>null);
    if(!Number.isFinite(body?.lat)||!Number.isFinite(body?.lon)||Math.abs(body.lat)>90||Math.abs(body.lon)>180){
        return NextResponse.json({temp:null},{status:400});
    }
    const lat=Number(body.lat.toFixed(2)),lon=Number(body.lon.toFixed(2));
    if(process.env.KNOBLY_LOCAL_PREVIEW==='1'){
        // Preview only requests public city forecasts, never a visitor's coordinates.
        const distance=(name:string)=>Math.hypot(cities[name][0]-lat,(cities[name][1]-lon)*Math.cos(lat*Math.PI/180));
        const closest=Object.keys(cities).sort((a,b)=>distance(a)-distance(b))[0];
        if(distance(closest)>.45)return NextResponse.json({temp:null});
        return forecast(closest,...cities[closest]);
    }
    return forecast('My location',lat,lon);
}
async function forecast(city:string,lat:number,lon:number){
    const custom=city==='My location';
    const empty=()=>NextResponse.json({city,temp:null,code:null},{headers:{'Cache-Control':'no-store'}});
    try{
        const query=new URLSearchParams({
            latitude:String(lat),longitude:String(lon),current:'temperature_2m,weather_code',
            daily:'sunrise,sunset',forecast_days:'1',timezone:'auto'
        });
        const response=await fetch('https://api.open-meteo.com/v1/forecast?'+query,{
            signal:AbortSignal.timeout(4500),...(custom?{cache:'no-store' as const}:{next:{revalidate:1200}})
        });
        if(!response.ok)return empty();
        const weather=await response.json();
        if(!Number.isFinite(weather.current?.temperature_2m))return empty();
        return NextResponse.json({
            city,temp:Math.round(weather.current.temperature_2m),code:weather.current.weather_code,
            sunrise:weather.daily?.sunrise?.[0]?.slice(11,16),sunset:weather.daily?.sunset?.[0]?.slice(11,16)
        },{headers:{'Cache-Control':custom?'no-store':'public, max-age=1200'}});
    }catch{return empty();}
}

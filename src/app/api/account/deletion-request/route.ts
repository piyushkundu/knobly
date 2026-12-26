import {authenticateUser} from '@/lib/user-api-auth';
import {getAdminDb} from '@/lib/firebase-admin';
import {FieldValue} from 'firebase-admin/firestore';

export async function POST(request:Request){
    const caller=await authenticateUser(request);
    if ('response' in caller) return caller.response;
    try {
        const ref=getAdminDb().collection('account_deletion_requests').doc(caller.uid);
        await ref.firestore.runTransaction(async tx=>{
            const existing=await tx.get(ref);
            if(!existing.exists)tx.create(ref,{uid:caller.uid,status:'pending',requestedAt:FieldValue.serverTimestamp()});
        });
        return Response.json({received:true},{status:202});
    }catch{
        return Response.json({received:false},{status:503});
    }
}
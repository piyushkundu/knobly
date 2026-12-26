import pkg from '../../../../package.json';

const {version}=pkg;
export function GET(){
    return Response.json({version},{headers:{'Cache-Control':'no-store'}});
}
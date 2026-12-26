const notes=document.querySelector('#notes'), statusLine=document.querySelector('[role=status]');
const nav=document.querySelector('nav'), article=document.querySelector('article');
function render(){
    nav.replaceChildren();
    const data=JSON.parse(localStorage.getItem('kd-offline')||'{}');
    if(!Object.keys(data).length) nav.textContent='Open Reading tools in a lesson and choose Save offline.';
    for(const [path,entry] of Object.entries(data)){
        const open=document.createElement('button');
        open.textContent=entry.title;
        open.onclick=()=>{
            article.textContent=entry.text;
            const remove=document.createElement('button');
            remove.textContent='Remove saved copy';
            remove.onclick=()=>{
                const current=JSON.parse(localStorage.getItem('kd-offline')||'{}');
                delete current[path];localStorage.setItem('kd-offline',JSON.stringify(current));
                article.replaceChildren();render();
            };
            article.prepend(remove,document.createElement('br'));
        };
        nav.append(open);
    }
}
try{
    notes.value=localStorage.getItem('knobly-notes')||'';
    notes.oninput=()=>{
        try{localStorage.setItem('knobly-notes',notes.value);statusLine.textContent='Saved on this device';}
        catch{statusLine.textContent='Could not save. Copy your notes before closing.';}
    };
    render();
}catch{statusLine.textContent='Local storage unavailable.';}

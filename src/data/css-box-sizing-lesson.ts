import type { CourseNode, StyleLesson } from '@/lib/style-course-types';
const text = (value:string):CourseNode => ({text:value});
const block = (tag:string,value:string):CourseNode => ({tag,children:[text(value)]});
const row = (...values:string[]):CourseNode => ({tag:'tr',children:values.map(value=>block('td',value))});
const example = `.box {
  width: 300px;
  padding: 20px;
  border: 10px solid #2563eb;
  margin: 16px;
}
.content { box-sizing: content-box; }
.border  { box-sizing: border-box; }`;
export const boxSizingLesson: StyleLesson = {
  id:'box-sizing',title:'Box Sizing 📦',group:'Properties & layout',source:'Knobly original lesson',
  summary:'box-sizing batata hai ki CSS ki width aur height mein kya count hoga. content-box mein sirf content; border-box mein content + padding + border count hote hain.',
  remember:'Dono modes mein margin bahar rehta hai. border-box padding ko hatata nahi: usi declared width ke andar content ki jagah chhoti hoti hai.',
  practice:'Dono boxes ki width 300px rakhein. Padding badha kar dekhein: content-box ka outer size badhega, border-box ka content area chhota hoga.',
  examples:[example],
  demo:{html:'<!DOCTYPE html>\n<html lang="en">\n<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Content-box vs Border-box</title></head>\n<body><h1>Same width. Different calculation.</h1><p>Both boxes declare width: 300px, padding: 20px, border: 10px.</p><h2>content-box: 360px outside</h2><div class="box content">300px content + 40px padding + 20px border</div><h2>border-box: 300px outside</h2><div class="box border">240px content + 40px padding + 20px border</div><p>Margin stays outside both boxes.</p></body>\n</html>',css:'body { margin: 0; padding: 24px; font: 15px/1.6 Arial, sans-serif; color: #243651; background: #f4f7fc; }\nh1 { font-size: 24px; }\nh2 { font-size: 16px; }\n'+example+'\n.box { background: #dbeafe; overflow-wrap: anywhere; }\n.border { border-color: #7c3aed; background: #f3e8ff; }'},
  nodes:[
    block('h2','1. Pehle samjhein: width kiski hai?'),
    block('p','Har CSS box ke andar content hota hai, uske aas-paas padding aur uske baad border hota hai. Margin doosre elements se bahar ka gap deta hai. box-sizing in layers ko banata nahi; yeh width aur height ki calculation ka rule choose karta hai.'),
    block('h2','2. content-box: width sirf content ki'),
    block('p','Ek normal div ki initial box-sizing value content-box hoti hai. width: 300px ka matlab content ke liye 300px. Left/right padding aur border iske upar extra judenge. Project ki reset stylesheet initial behaviour ko badal sakti hai, isliye comparison mein value explicitly likhein.'),
    {code:'.content {\n  box-sizing: content-box;\n  width: 300px;\n  padding: 20px;\n  border: 10px solid #2563eb;\n}\n/* Outer width = 300 + 20 + 20 + 10 + 10 = 360px */'},
    block('p','Content-box ka formula: outer width = declared width + left/right padding + left/right border. Yahan andar ka content 300px hi rahega; bahar se box 360px chauda hoga.'),
    block('h2','3. border-box: width poore bordered box ki'),
    block('p','width: 300px ab content, padding aur border ko mila kar 300px hai. Padding 40px aur border 20px lete hain, isliye content ke liye 300 − 40 − 20 = 240px bachte hain. Bahar ka box 300px hi rehta hai.'),
    {code:'.border {\n  box-sizing: border-box;\n  width: 300px;\n  padding: 20px;\n  border: 10px solid #7c3aed;\n}\n/* Outer width = 300px */\n/* Content width = 300 - 40 - 20 = 240px */'},
    block('h2','4. Same CSS values, side-by-side calculation'),
    {tag:'table',children:[{tag:'thead',children:[{tag:'tr',children:['What is measured?','content-box','border-box'].map(value=>block('th',value))}]},{tag:'tbody',children:[row('Declared width','300px','300px'),row('Left + right padding','40px','40px'),row('Left + right border','20px','20px'),row('Content area width','300px','240px'),row('Outer bordered width','360px','300px'),row('With 16px margin on both sides','392px total horizontal space','332px total horizontal space')]}]},
    block('p','Margin dono calculations mein declared width ka hissa nahi hai. Upar 16px + 16px margin bahar add kiya hai; ise bordered width se alag padhein.'),
    block('h2','5. Height par bhi yahi rule lagta hai'),
    block('p','Agar height: 100px, padding: 20px aur border: 10px ho: content-box mein content ki height 100px aur outer height 160px hogi. border-box mein outer height 100px aur content height 40px hogi. Yeh calculation fixed height ke liye hai; height: auto content ke saath badh sakti hai.'),
    block('h2','6. Apne page mein border-box kyun use karein?'),
    block('p','Cards, inputs aur 100%-wide sections ko size dena aasaan hota hai, kyunki padding add karne par declared width ke bahar extra width nahi judti. Content-box bhi valid hai: jab content area ka exact size chahiye, use explicitly choose kar sakte hain.'),
    {code:'/* A common project reset */\n*,\n*::before,\n*::after {\n  box-sizing: border-box;\n}'},
    block('p','border-box khud padding, margin ya spacing add nahi karta. Yeh elements ko Flexbox ki tarah arrange bhi nahi karta. Bas width aur height mein kya include hoga, woh decide karta hai.'),
    block('h2','7. Khud calculate karein'),
    block('p','width: 200px; padding: 10px; border: 5px solid; margin: 12px. Pehle content-box, phir border-box ka content width aur outer width nikalein.'),
    {tag:'details',children:[block('summary','Check the answer'),block('p','content-box: content 200px, outer 230px, margins ke saath 254px. border-box: content 170px, outer 200px, margins ke saath 224px.')]},
  ],
};

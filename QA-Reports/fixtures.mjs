export const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
export const photo=(i=0)=>({name:'home'+i+'.png',mimeType:'image/png',buffer:png});
export const enquiry={name:'Asha Patil',email:'asha@example.invalid',message:'Is a visit possible this Sunday?'};
export const flatData={name:'Local Mumbai flat',address:'Navi Mumbai',description:'Example test flat',offer:true,parking:true,furnished:true,regularPrice:50000,discountedPrice:40000,bathrooms:1,bedrooms:2,type:'rent'};

const $=id=>document.getElementById(id);
let selectedFile=null;
const input=$("imageInput"), readBtn=$("readBtn"), translateBtn=$("translateBtn");
input.addEventListener("change",()=>{
  selectedFile=input.files?.[0]||null;
  if(!selectedFile){readBtn.disabled=true;return}
  $("preview").src=URL.createObjectURL(selectedFile);
  $("previewWrap").hidden=false; readBtn.disabled=false;
  $("status").textContent="เลือกรูปแล้ว พร้อมอ่านข้อความ";
});
$("clearImage").addEventListener("click",()=>{
  selectedFile=null;input.value="";$("previewWrap").hidden=true;readBtn.disabled=true;$("status").textContent="ยังไม่ได้เลือกรูปภาพ";
});
$("sourceText").addEventListener("input",()=>translateBtn.disabled=!$("sourceText").value.trim());
readBtn.addEventListener("click",async()=>{
  if(!selectedFile||!window.Tesseract)return;
  readBtn.disabled=true;$("progress").hidden=false;$("bar").style.width="0%";$("status").textContent="กำลังอ่านข้อความจากภาพ…";
  try{
    const lang=$("lang").value==="auto"?"eng":$("lang").value;
    const worker=await Tesseract.createWorker(lang,1,{logger:m=>{
      if(m.status==="recognizing text"){$("bar").style.width=Math.round((m.progress||0)*100)+"%";$("status").textContent="กำลังอ่านภาพ "+Math.round((m.progress||0)*100)+"%";}
    }});
    const result=await worker.recognize(selectedFile);
    await worker.terminate();
    $("sourceText").value=(result.data.text||"").trim();
    translateBtn.disabled=!$("sourceText").value;
    $("status").textContent=$("sourceText").value?"อ่านข้อความเสร็จแล้ว":"ไม่พบข้อความ ลองเลือกรูปที่คมชัดขึ้น";
  }catch(e){$("status").textContent="อ่านภาพไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";console.error(e)}
  finally{readBtn.disabled=false;$("progress").hidden=true}
});
translateBtn.addEventListener("click",async()=>{
  const text=$("sourceText").value.trim();if(!text)return;
  translateBtn.disabled=true;translateBtn.textContent="กำลังแปล…";$("translation").textContent="กำลังติดต่อบริการแปลภาษา";
  try{
    const source=$("lang").value;
    const from=({chi_sim:"zh",chi_tra:"zh",jpn:"ja",kor:"ko",eng:"en",auto:"auto"})[source]||"auto";
    const url="https://api.mymemory.translated.net/get?q="+encodeURIComponent(text.slice(0,450))+"&langpair="+from+"|th";
    const res=await fetch(url);if(!res.ok)throw new Error("translation service error");
    const data=await res.json();
    const translated=data?.responseData?.translatedText;
    if(!translated)throw new Error("empty translation");
    $("translation").textContent=decodeHtml(translated);
  }catch(e){$("translation").textContent="แปลไม่สำเร็จในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง"}
  finally{translateBtn.disabled=false;translateBtn.textContent="แปลเป็นภาษาไทย"}
});
function decodeHtml(s){const t=document.createElement("textarea");t.innerHTML=s;return t.value}
$("copySource").addEventListener("click",()=>copy($("sourceText").value));
$("copyThai").addEventListener("click",()=>copy($("translation").textContent));
async function copy(s){try{await navigator.clipboard.writeText(s);$("status").textContent="คัดลอกแล้ว"}catch{$("status").textContent="ไม่สามารถคัดลอกได้"}}
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});

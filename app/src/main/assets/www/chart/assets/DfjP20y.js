let t=null;function n(){return t??=fetch("/cdn-cgi/trace",{credentials:"omit"}).then(e=>e.ok?e.text():"").then(e=>/^loc=([A-Z0-9]{2})$/m.exec(e)?.[1]??null,()=>null)}export{n as g};

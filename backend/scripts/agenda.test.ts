import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { Duplex } from "node:stream";
import { randomUUID } from "node:crypto";
import { day, task, habit, entry } from "../src/agenda";

test("datas, horários e quantidades", () => {
  assert.equal(day("2024-02-29"),"2024-02-29");
  assert.throws(()=>day("2026-02-29"));
  assert.throws(()=>task({titulo:"a",horarioLembrete:"24:00"}));
  assert.throws(()=>task({titulo:"a",dataPrevista:"2026-01-01T10:00"}));
  assert.throws(()=>habit({titulo:"a",dataInicio:"2026-01-02",dataFim:"2026-01-01",tipo:"construir",metaDiaria:1,unidadeMedida:"ml"}));
  for (const quantidade of [0,-1,0.000001,1e9,"2"]) assert.throws(()=>entry({quantidade}));
  assert.equal(entry({quantidade:0.00025}).quantidade,0.00025);
  assert.equal(entry({quantidade:0.125}).quantidade,0.125);
});

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || "postgres://localhost/test";
process.env.JWT_SECRET = randomUUID();
const {app} = require("../src/app");
const server = createServer(app);

// Exercita o parser HTTP e o Express sem abrir uma porta.
function call(method:string,path:string,status:number,body?:object,token=""): Promise<any> {
  return new Promise((resolve,reject)=>{
    let response = "";
    const socket = new Duplex({
      read(){},
      write(chunk,_,done){ response += chunk.toString(); done(); }
    });
    socket.on("error",reject);
    socket.on("finish",()=>{
      try {
        const [headers,data] = response.split("\r\n\r\n");
        assert.equal(Number(headers.split(" ")[1]),status,method+" "+path+": "+data);
        resolve(data ? JSON.parse(data) : null);
      } catch(err) { reject(err); }
    });
    server.emit("connection",socket);
    const json = body ? JSON.stringify(body) : "";
    socket.push(`${method} /api/${path} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\nAuthorization: Bearer ${token}\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(json)}\r\n\r\n${json}`);
  });
}

test("rotas privadas exigem login",async()=>{
  for (const path of ["usuarios/me","notas","tarefas","habitos","habitos/1/registros","habitos/1/progresso"])
    await call("GET",path,401);
});

test("CRUD, propriedade e progresso diário", {skip: !process.env.TEST_DATABASE_URL},async t=>{
  async function account(){
    const user = {nome:"Teste",email:randomUUID()+"@example.org",senha:randomUUID()};
    await call("POST","usuarios",201,user);
    const {token} = await call("POST","login",200,user);
    assert.ok(token);
    t.after(async()=>{await call("DELETE","usuarios/me",204,undefined,token)});
    return (method:string,path:string,status:number,body?:object)=>call(method,path,status,body,token);
  }
  const api = await account(), other = await account();
  const me = await api("GET","usuarios/me",200);
  assert.equal((await api("PUT","usuarios/me",200,{nome:"Novo",email:me.email})).nome,"Novo");
  const task = await api("POST","tarefas",201,{titulo:"A"});
  const path = "tarefas/"+task.id;
  assert.equal((await api("GET",path,200)).titulo,"A");
  assert.equal((await api("GET","tarefas",200)).length,1);
  await other("GET",path,404);
  assert.ok((await api("PUT",path,200,{titulo:"A",status:"concluida"})).dataConclusao);
  assert.equal((await api("PUT",path,200,{titulo:"A"})).dataConclusao,null);
  await api("DELETE",path,204);
  const h = {titulo:"Agua",tipo:"construir",unidadeMedida:"ml",metaDiaria:2000,dataInicio:"2026-01-01"};
  const {id} = await api("POST","habitos",201,h);
  const base = "habitos/"+id, records = base+"/registros";
  assert.equal((await api("GET","habitos",200))[0].id,id);
  assert.equal((await api("GET",base,200)).metaDiaria,2000);
  await other("GET",base,404);
  await api("PUT",base,200,h);
  await other("POST",records,404,{quantidade:1});
  const first = await api("POST",records,201,{quantidade:400,dataHora:"2026-02-02T02:59:59Z"});
  assert.equal((await api("GET",records+"/"+first.id,200)).quantidade,400);
  await other("GET",records+"/"+first.id,404);
  await api("PUT",records+"/"+first.id,200,{quantidade:500});
  await api("POST",records,201,{quantidade:300,dataHora:"2026-02-01T13:00:00Z"});
  await api("POST",records,201,{quantidade:100,dataHora:"2026-02-02T03:00:00Z"});
  assert.equal((await api("GET",records,200)).length,3);
  assert.equal((await api("GET",base+"/progresso?data=2026-02-01",200)).percentual,40);
  await api("DELETE",records+"/"+first.id,204);
  const note = await api("POST","notas",201,{titulo:"A",conteudo:"B",habitoId:id});
  assert.equal((await api("GET","notas/"+note.id,200)).habitoId,id);
  await api("PUT","notas/"+note.id,200,{titulo:"Teste",conteudo:"B",habitoId:id});
  assert.equal((await api("GET","notas",200))[0].titulo,"Teste");
  await api("DELETE",base,409);
  await api("DELETE","notas/"+note.id,204);
  await api("DELETE",base,204);
});

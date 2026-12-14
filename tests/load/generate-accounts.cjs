const fs=require("node:fs");
const path=require("node:path");
const file=path.join(__dirname,"accounts.json");
const limit=Number(process.argv[2]||100);
if(!Number.isInteger(limit)||limit<1||limit>100)throw Error("Account count must be 1–100");
const accounts=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8")):[];
const emails=new Set(accounts.map(a=>a.email));
let i=1;
while(accounts.length<limit){
 const email="loadtest"+i+"@example.test";
 if(!emails.has(email)){accounts.push({email,password:"TalklyTest@"+(10000+i)});emails.add(email);}
 i++;
}
fs.writeFileSync(file,JSON.stringify(accounts,null,2));
console.log("Total synthetic accounts:",accounts.length);

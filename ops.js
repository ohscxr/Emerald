export const MENU=[
{n:"Limited Edition",i:[
["Seared King Scallops","Cauliflower purée, brown butter, toasted hazelnuts, herb oil",60],
["Osso Buco alla Milanese","Braised veal shank, saffron risotto, gremolata, red wine jus",90],
["Dark Chocolate & Black Cherry Mousse","Cherry compote, chocolate biscuit, edible gold leaf",45],
["Midnight Veil Cocktail","Gin, blackberry liqueur, elderflower, lemon, sparkling champagne",55]]},
{n:"Appetizer",i:[
["Rosemary Focaccia","Italian flatbread with fresh rosemary and coarse sea salt",45],
["Calamares","Crispy squid, sea salt, white pepper, garlic, chilli, garlic aioli",45],
["Caviar Toast","Brioche with butter, crème fraîche and caviar",60]]},
{n:"Entrée",i:[
["Filet Mignon","Tender steak with garlic mashed potatoes and seasonal vegetables",90],
["Duck à l’Orange","Roasted duck breast with orange glaze and vegetables",80],
["Grilled Lobster Tails","Butterflied tails with garlic & herb butter",80],
["Chicken Supreme","Herb roasted chicken breast, creamy potatoes and vegetables",70]]},
{n:"Dessert",i:[
["Sticky Toffee Pudding","Date sponge, warm toffee sauce, vanilla ice cream",45],
["Pink Champagne Cake","Champagne infused cake with whipped vanilla buttercream",45],
["Lemon Meringue Pie","Shortened pastry, lemon curd, meringue, chocolate shavings",45]]},
{n:"Alcoholic",i:[
["Espresso Martini","Espresso, coffee liqueur and vodka",55],
["Aperol Spritz","Aperol, Prosecco and soda water",55],
["White Russian","Vodka, coffee liqueur and cream over ice",55],
["Glass of Red Wine","Marlowe Syrah",35],
["Glass of White Wine","Marlowe Riesling",35],
["Glass of Champagne","Bleuter’d Champagne",40],
["Bottle of Red Wine","Marlowe Syrah",130],
["Bottle of White Wine","Marlowe Riesling",130],
["Bottle of Champagne","Bleuter’d Champagne",150]]},
{n:"Non Alcoholic",i:[
["Cranberry Spritz","Cranberry juice and sparkling water",40],
["Roy Rogers","Cola, grenadine syrup, maraschino cherry",40],
["Elderflower Fizz","Sparkling water and elderflower syrup",40]]}
];

// Flat split: servers keep 40% of sales as commission, the business keeps 60%.
export const COMMISSION=0.4;
export const find=k=>{const [a,b]=k.split("-");return MENU[a].i[b]};
export const cntOf=t=>Object.values(t.items).reduce((a,b)=>a+b,0);
export const subOf=t=>Object.keys(t.items).reduce((a,k)=>a+find(k)[2]*t.items[k],0);
export const totOf=t=>subOf(t)*(1+t.tip/100);
// Shared by the browser (optimistic UI) and the Worker (source of truth).
export function apply(S,o){
  S.servers=S.servers||[];S.pay=S.pay||{};if(S.commission==null)S.commission=0;
  const t=S.tables.find(x=>x.id===o.id);
  switch(o.type){
    case"add":
      if(S.tables.some(x=>x.id===o.id))break;
      S.tables.push({id:String(o.id).slice(0,40),name:String(o.name||"Table "+S.next).slice(0,24),items:{},tip:0,split:1});S.next++;break;
    case"item":
      if(!t||!/^\d+-\d+$/.test(o.k)||!find(o.k))break;
      {const q=Math.max(0,(t.items[o.k]||0)+(o.d>0?1:-1));if(q)t.items[o.k]=q;else delete t.items[o.k]}break;
    case"tip":if(t)t.tip=[0,15,18,20].includes(o.v)?o.v:0;break;
    case"split":if(t)t.split=Math.min(50,Math.max(1,(o.v|0)||1));break;
    case"clear":if(t)t.items={};break;
    case"server+":
      if(!S.servers.some(x=>x.id===o.id)&&String(o.name||"").trim())S.servers.push({id:String(o.id).slice(0,40),name:String(o.name).trim().slice(0,24)});break;
    case"server-":
      S.servers=S.servers.filter(x=>x.id!==o.id);S.tables.forEach(x=>{if(x.server===o.id)x.server=null});break;
    case"assign":if(t)t.server=S.servers.some(x=>x.id===o.sid)?o.sid:null;break;
    case"pay":if(t&&cntOf(t)){S.closed.n++;S.closed.t+=totOf(t);
      const sv=S.servers.find(x=>x.id===t.server),k=sv?sv.id:"none";
      const p=S.pay[k]||(S.pay[k]={name:sv?sv.name:"Unassigned",n:0,sales:0,tips:0});
      p.n++;p.sales+=subOf(t);p.tips+=subOf(t)*t.tip/100}
    case"void":if(t)S.tables=S.tables.filter(x=>x!==t);break;
  }
  return S;
}

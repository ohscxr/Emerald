export const MENU=[
{n:"Limited Edition",i:[
["Baked Camembert en Croûte","Warm camembert wrapped in golden puff pastry, served with cranberry compote and toasted walnuts",60],
["Turkey Roulade","Herb stuffed turkey breast with cranberry jus, roasted potatoes and buttered greens",90],
["Chestnut Mont Blanc","A crisp meringue base topped with whipped vanilla cream and sweet chestnut purée, finished with a dusting of icing sugar",45],
["Frosted Pear Martini","A delicate blend of pear vodka, elderflower liqueur and fresh lemon, shaken until chilled and served with a pear garnish",55],
["Frosted Pear Martini","A blend of Madagascan vanilla, spiced gingerbread, caramel and silky cream, delicately shaken and served chilled. Finished with a cinnamon dusted vanilla foam",55]]},
{n:"Appetizer",i:[
["Rosemary Focaccia","A classic Italian flatbread topped with fresh rosemary leaves and coarse sea salt",45],
["Calamares","Crispy squid tossed with sea salt, cracked white pepper, garlic, and fresh chilli, served with garlic aioli",45],
["Caviar Toast","Brioche topped with butter, crème fraîche and caviar",60]]},
{n:"Entrée",i:[
["Filet Mignon","A premium, tender steak with garlic mashed potatoes and seasonal vegetables",90],
["Duck à l’Orange","Roasted duck breast served with orange glaze and vegetables",80],
["Grilled Lobster Tails","Butterflied lobster tails cooked over a grill and served with garlic & herb butter",80],
["Chicken Supreme","Herb roasted chicken breast with creamy potatoes and vegetables",70]]},
{n:"Dessert",i:[
["Dark Chocolate & Black Cherry Mousse","Dark chocolate mousse filled with black cherry compote, resting on a delicate chocolate biscuit, finished with edible gold leaf",45],
["Pink Champagne Cake","A champagne infused cake with whipped vanilla buttercream",45],
["Lemon Meringue Pie","A dessert pie consisting of a shortened pastry base filled with lemon curd and topped with meringue and chocolate shavings",45]]},
{n:"Alcoholic",i:[
["Espresso Martini","Espresso, coffee liqueur, and vodka, served in a martini glass",55],
["Aperol Spritz","A sparkling wine-based cocktail consisting of Aperol, Prosecco and soda water",55],
["White Russian","A cocktail made with vodka, coffee liqueur and cream served with ice",55],
["Glass of Red Wine","A glass of the Marlowe Syrah red wine",35],
["Glass of White Wine","A glass of the Marlowe Riesling white wine",35],
["Glass of Champagne","A glass of the Bleuter’d Champagne",40],
["Bottle of Red Wine","A bottle of the Marlowe Syrah red wine",130],
["Bottle of White Wine","A bottle of the Marlowe Riesling white wine",130],
["Bottle of Champagne","A bottle of the Bleuter’d Champagne",150]]},
{n:"Non Alcoholic",i:[
["Cranberry Spritz","A refreshing non-alcoholic drink containing cranberry juice and sparkling water",40],
["Roy Rogers","A non-alcoholic mixed drink made with cola and grenadine syrup, garnished with a maraschino cherry",40],
["Elderflower Fizz","A non-alcoholic drink made with sparkling water and elderflower syrup",40]]}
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
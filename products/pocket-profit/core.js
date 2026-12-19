(function(root){'use strict';
function amount(v,label){if(v===''||v==null)return 0;var n=Number(v);if(!Number.isFinite(n)||n<0||n>1000000)throw Error('Check '+label+'. Enter a valid non-negative amount.');return n;}
function pct(v,label,required){if((v===''||v==null)&&required)throw Error(label+' is required in Main Profile.');if(v===''||v==null)return 0;var n=Number(v);if(!Number.isFinite(n)||n<0||n>100)throw Error(label+' must be between 0 and 100.');return n;}
function cents(n){return Math.round((n+Number.EPSILON)*100);}
function profile(p){p=p||{};return{fee:pct(p.feePercent,'Selling fee estimate',true),ad:pct(p.adPercent,'Promoted listing estimate',false),fixed:amount(p.fixedFee,'fixed fee'),extra:amount(p.extraFee,'additional fee'),reserve:p.reservePercent===''||p.reservePercent==null?null:pct(p.reservePercent,'Chosen reserve',false)};}
function inputs(x){x=x||{};return{price:amount(x.sellingPrice,'selling price'),buyer:amount(x.buyerShipping,'buyer shipping'),item:amount(x.itemCost,'item cost'),ship:amount(x.shippingCost,'shipping cost'),pack:amount(x.packagingCost,'packaging cost'),other:amount(x.otherCosts,'other costs'),target:amount(x.targetProfit,'desired profit')};}
function calculate(x,p0){x=inputs(x);var p=profile(p0),gross=cents(x.price)+cents(x.buyer),market=Math.round(gross*p.fee/100),ad=Math.round(gross*p.ad/100),fixed=cents(p.fixed),extra=cents(p.extra),direct=cents(x.item)+cents(x.ship)+cents(x.pack)+cents(x.other),costs=direct+market+ad+fixed+extra,profit=gross-costs,reserve=p.reserve===null?null:Math.round(Math.max(0,profit)*p.reserve/100);return{gross:gross/100,marketplaceFee:market/100,promotedFee:ad/100,fixedFees:(fixed+extra)/100,directCosts:direct/100,totalCosts:costs/100,profit:profit/100,reserve:reserve===null?null:reserve/100,afterReserve:reserve===null?null:(profit-reserve)/100,margin:gross?profit/gross*100:null,reserveConfigured:p.reserve!==null};}
function reversePrice(x,p){x=inputs(x);profile(p);var target=cents(x.target);function reaches(pc){return cents(calculate({sellingPrice:pc/100,buyerShipping:x.buyer,itemCost:x.item,shippingCost:x.ship,packagingCost:x.pack,otherCosts:x.other,targetProfit:x.target},p).profit)>=target;}var hi=Math.max(100,cents(x.price),target+cents(x.item)+cents(x.ship)+cents(x.pack)+cents(x.other)+cents(p.fixedFee||0)+cents(p.extraFee||0));while(!reaches(hi/100)&&hi<100000000)hi*=2;if(!reaches(hi/100))return null;var lo=0;while(lo<hi){var mid=Math.floor((lo+hi)/2);if(reaches(mid))hi=mid;else lo=mid+1;}return lo/100;}
function importDocument(doc){
 if(!doc||typeof doc!=='object'||Array.isArray(doc))throw Error('The selected JSON must contain a profile object.');
 if(doc.product!==undefined&&doc.product!=='TCD eBay Pocket Profit')throw Error('This backup belongs to a different product.');
 var source=doc.profile&&typeof doc.profile==='object'&&!Array.isArray(doc.profile)?doc.profile:doc;
 var allowed=['sellerName','storeName','taxYear','sellerRegion','feePercent','adPercent','fixedFee','extraFee','federalTax','selfEmploymentTax','stateTax','localTax','otherTax','reservePercent'];
 var percentages=['feePercent','adPercent','federalTax','selfEmploymentTax','stateTax','localTax','otherTax','reservePercent'];
 var amounts=['fixedFee','extraFee'];
 var clean={};
 allowed.forEach(function(key){
  if(!Object.prototype.hasOwnProperty.call(source,key))return;
  var value=source[key];
  if(value===null)value='';
  if(percentages.indexOf(key)>=0&&value!==''){
   var n=Number(value);if(!Number.isFinite(n)||n<0||n>100)throw Error(key+' must be a number between 0 and 100.');
   value=String(n);
  }else if(amounts.indexOf(key)>=0&&value!==''){
   var a=Number(value);if(!Number.isFinite(a)||a<0||a>1000000)throw Error(key+' must be a valid non-negative amount.');
   value=String(a);
  }else if(key==='taxYear'&&value!==''){
   var year=Number(value);if(!Number.isInteger(year)||year<2020||year>2100)throw Error('taxYear must be a year from 2020 through 2100.');
   value=String(year);
  }else if(['sellerName','storeName','sellerRegion'].indexOf(key)>=0){
   if(typeof value!=='string')value=String(value);
   value=value.slice(0,100);
  }
  clean[key]=value;
 });
 if(!Object.keys(clean).length)throw Error('No recognized Main Profile fields were found in this JSON.');
 var importedHistory=null;
 if(Object.prototype.hasOwnProperty.call(doc,'history')){
  if(!Array.isArray(doc.history))throw Error('The backup history must be an array.');
  importedHistory=doc.history.slice(0,100).map(function(entry){
   if(!entry||typeof entry!=='object'||!entry.inputs||typeof entry.inputs!=='object'||!entry.result||typeof entry.result!=='object')throw Error('A saved calculation in this backup is incomplete.');
   var inputsOut={};
   ['sellingPrice','buyerShipping','itemCost','shippingCost','packagingCost','otherCosts','targetProfit'].forEach(function(key){
    var v=entry.inputs[key];if(v===undefined||v===null||v==='')v=0;
    var n=Number(v);if(!Number.isFinite(n)||n<0||n>1000000)throw Error('A saved calculation contains an invalid '+key+'.');
    inputsOut[key]=String(n);
   });
   var profit=Number(entry.result.profit),margin=entry.result.margin===null?null:Number(entry.result.margin);
   if(!Number.isFinite(profit)||!(margin===null||Number.isFinite(margin)))throw Error('A saved calculation contains invalid results.');
   return{name:String(entry.name||'Imported item').slice(0,100),date:String(entry.date||'Imported').slice(0,80),inputs:inputsOut,result:{profit:profit,margin:margin}};
  });
 }
 return{profile:clean,history:importedHistory};
}
var api={calculate:calculate,reversePrice:reversePrice,normalizeProfile:profile,normalizeInputs:inputs,cents:cents,importDocument:importDocument};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.TCDPocketProfitCore=api;
}(typeof globalThis!=='undefined'?globalThis:this));
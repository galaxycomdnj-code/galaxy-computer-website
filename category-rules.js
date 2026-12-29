/* Shared category matching rules for Home and Product pages. */
(() => {
  const normalizeCategoryText = value => String(value || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
function productIsPowerDevice(product){
 const category=normalizeCategoryText(product.category);
 const identity=normalizeCategoryText([product.subcategory,product.name,product.description].filter(Boolean).join(' '));
 return ['ips','ups','power','power and ups','power ups'].includes(category)||/\b(ips|ups|inverter|power backup|voltage stabilizer|avr|power supply)\b/.test(identity);
}
function productIsMonitor(product){
 const category=normalizeCategoryText(product.category);
 const sub=normalizeCategoryText(product.subcategory);
 const name=normalizeCategoryText(product.name);
 if(['ips','ups','power','power and ups','power ups'].includes(category))return false;
 if(['monitor','monitors'].includes(category)||['monitor','monitors'].includes(sub))return true;
 // A cable/converter mentioning a monitor in its compatibility text is not a monitor.
 if(/\b(cable|converter|adapter|docking station)\b/.test(name))return false;
 return /\b(monitor|monitors|display|displays)\b/.test(name);
}
function productSpeakerSubcategory(product){
 const category=normalizeCategoryText(product.category),sub=normalizeCategoryText(product.subcategory);
 const name=normalizeCategoryText(product.name),description=normalizeCategoryText(product.description);
 const identity=' '+sub+' '+name+' '+description+' ';
 if(productIsMonitor(product)||productIsPowerDevice(product))return '';
 if(/\b(headphone|headphones|headset|earphone|earphones|earbud|earbuds|airpod|airpods|neckband|gaming headset)\b/.test(identity))return '';
 if(/\b(home theater|home theatre)\b/.test(identity))return 'Home Theater';
 if(/\bsoundbar\b/.test(identity))return 'Soundbar';
 if(/\bsubwoofer\b/.test(identity))return 'Subwoofer';
 if(/\bportable speaker\b/.test(identity)||(/\bportable\b/.test(name)&&/\b(speaker|speakers)\b/.test(name)))return 'Portable Speaker';
 if(/\bbluetooth speaker\b/.test(identity)||/\b(speaker|speakers)\b/.test(identity))return 'Bluetooth Speaker';
 return '';
}
function productIsSpeaker(product){return Boolean(productSpeakerSubcategory(product));}
function audioAccessoryCanonicalType(requested){
 const key=normalizeCategoryText(requested);
 const aliases={headphone:['headphone','headphones'],earphone:['earphone','earphones'],earbuds:['earbud','earbuds','airpod','airpods'],headset:['headset','headsets','gaming headset'],neckband:['neckband','neckbands']};
 return Object.keys(aliases).find(type=>aliases[type].some(alias=>normalizeCategoryText(alias)===key))||'';
}
function productAudioAccessoryType(product){
 const sub=' '+normalizeCategoryText(product.subcategory)+' ';
 const name=' '+normalizeCategoryText(product.name)+' ';
 const checks=[['neckband',/\bneckbands?\b/],['headset',/\bheadsets?\b/],['headphone',/\bheadphones?\b/],['earphone',/\bearphones?\b/],['earbuds',/\b(earbuds?|airpods?)\b/]];
 for(const [type,pattern] of checks){if(pattern.test(name))return type;}
 for(const [type,pattern] of checks){if(pattern.test(sub))return type;}
 return '';
}
function productMatchesAudioSubcategory(product,requested){
 const canonical=audioAccessoryCanonicalType(requested);
 return Boolean(canonical)&&productAudioAccessoryType(product)===canonical;
}
function productIsHeadphoneAccessory(product){return Boolean(productAudioAccessoryType(product));}
function productIsPowerBank(product){
 const text=' '+normalizeCategoryText([product.subcategory,product.name,product.description].filter(Boolean).join(' '))+' ';
 return /\b(power bank|powerbank|portable charger)\b/.test(text);
}
function productMatchesHomeApplianceSubcategory(product,requested){
 const key=normalizeCategoryText(requested);if(!key)return false;
 const category=normalizeCategoryText(product.category||''),sub=normalizeCategoryText(product.subcategory||'');
 const name=normalizeCategoryText([product.name,product.description].filter(Boolean).join(' '));
 const aliases={'electric kettle':['kettle','electric kettle'],'microwave oven':['microwave','microwave oven','micro oven'],'blender and juicer':['blender','juicer'],'water heater geyser':['water heater','geyser'],'coffee machine':['coffee machine','coffee maker'],'wet and dry vacuum cleaner':['wet dry vacuum','wet and dry vacuum'],'floor cleaning machine':['floor cleaning machine','floor cleaner'],'commercial vacuum cleaner':['commercial vacuum'],'paper shredder':['paper shredder','shredder'],'laminating machine':['laminator','laminating machine'],'binding machine':['binding machine','binding'],'attendance machine':['attendance machine','time attendance'],'currency counting machine':['currency counting machine','money counting machine','note counting machine'],'document scanner':['document scanner','scanner']};
 const terms=aliases[key]||[key];
 return category===key||sub===key||terms.some(term=>{const normalized=normalizeCategoryText(term);return normalized&&(' '+name+' ').includes(' '+normalized+' ');});
}
function productMatchesParentCategory(product,parent){
 const key=normalizeCategoryText(parent);if(!key)return true;
 const category=normalizeCategoryText(product.category||'');
 if(key==='home appliances'||key==='home appliance'){
  const applianceCategories=new Set(['home appliances','home appliance','home equipment','office equipment','appliances','kettle','electric kettle','micro oven','microwave oven','refrigeration','cooling and heating','water appliances','cleaning appliances','personal and household appliances','office environment','office pantry appliances','office cleaning','office utility appliances']);
  const applianceTerms=/\b(rice cooker|blender|juicer|kettle|toaster|microwave|micro oven|air fryer|induction cooker|sandwich maker|coffee maker|coffee machine|ceiling fan|table fan|stand fan|wall fan|air cooler|room heater|air conditioner|water purifier|water dispenser|water pump|geyser|vacuum cleaner|washing machine|steam cleaner|floor cleaner|electric iron|hair dryer|hair straightener|sewing machine|electric shaver|refrigerator|deep freezer|mini fridge|air purifier|dehumidifier|air curtain|exhaust fan|water boiler|water cooler|paper shredder|laminating machine|binding machine|attendance machine|currency counting machine|document scanner|hand dryer)\b/;
  const identity=normalizeCategoryText([product.category,product.subcategory,product.name,product.description].filter(Boolean).join(' '));
  return applianceCategories.has(category)||applianceTerms.test(identity);
 }
 const sub=normalizeCategoryText(product.subcategory||'');
 const name=normalizeCategoryText([product.name,product.description].filter(Boolean).join(' '));
 const isSpeaker=productIsSpeaker(product);
 const isHeadphone=productIsHeadphoneAccessory(product);
 const isPowerBank=productIsPowerBank(product);
 const productText=' '+sub+' '+name+' ';
 const cableIdentity=' '+sub+' '+normalizeCategoryText(product.name)+' ';
 const isGamingHeadset=/\b(gaming headset|gaming headphone|gaming headphones)\b/.test(productText);
 const isCasing=/\b(casing|pc case|computer case)\b/.test(productText);
 const isCable=/\b(hdmi cable|displayport cable|vga cable|usb cable|type c cable|type-c cable|lan cable|ethernet cable|cable|converter|adapter)\b/.test(cableIdentity);
 const brand=normalizeCategoryText(product.brand||'');
 const subcategory=normalizeCategoryText(product.subcategory||'');
 const isBlissbond=brand==='blissbond'||subcategory==='blissbond'||/\bblissbond\b/.test(productText);
 const isMonitor=productIsMonitor(product);
 // Each subcategory has one parent: gaming headsets belong to Gaming; casing belongs to Components.
 if(key==='gadget')return category!=='gaming'&&!isSpeaker&&!isGamingHeadset&&!isCasing&&(isHeadphone||isPowerBank||category==='gadget'||/\b(smart watch|smartwatch|fitness band|charger|webcam|usb hub|card reader|bluetooth adapter|gaming gadget|smart home|smart plug|smart bulb|streaming device|tv box|portable ssd|mini projector|action camera|tripod|gimbal)\b/.test(productText));
 if(key==='gaming')return category==='gaming'||isGamingHeadset;
 if(key==='components')return category==='components'||isCasing||['ram','storage'].includes(category);
 if(['power','power and ups','power ups'].includes(key))return !isMonitor&&!isPowerBank&&!isCasing&&!isBlissbond&&(category==='ips'||category==='ups'||category==='power'||category==='power and ups'||category==='power ups'||productIsPowerDevice(product));
 if(key==='accessories')return (category==='accessories'||subcategory==='accessories'||category==='accessory')&&!isCable&&!/\b(laptop bag|laptop charger|laptop battery|laptop keyboard|laptop display|laptop stand|laptop speaker|laptop cooler|cooling pad)\b/.test(productText);
 if(['phone and tab','phone tab','phone & tab'].includes(key))return ['phone','phones','mobile','mobile phone','smartphone','tablet','tab','phone and tab','phone tab'].includes(category)||/\b(used phone|pre owned phone|pre-owned phone|new phone|feature phone|smartphone|tablet)\b/.test(productText);
 if(key==='laptop')return ['laptop','notebook'].includes(category)||/\b(laptop bag|laptop charger|laptop battery|laptop keyboard|laptop display|laptop stand|laptop speaker|laptop cooler|cooling pad)\b/.test(productText);
 if(key==='monitor'||key==='monitors')return isMonitor;
 if(key==='tv sound'||key==='tv and sound')return isSpeaker;
 const aliases={
  desktop:['desktop','branded desktop','custom pc','gaming pc','pc'],
  laptop:['laptop','notebook','new laptop','used laptop','gaming laptop','laptop accessories','laptop bag','laptop charger','laptop battery','laptop keyboard','laptop display','laptop stand','laptop speaker','laptop cooler','cooling pad'],
   'phone and tab':['phone','phones','mobile','mobile phone','smartphone','tablet','tab','phone and tab','phone tab','used phone','pre owned phone','new phone','feature phone'],
  components:['components','ram','storage'],
  'printer and office':['printer','printer office','printer and office','office'],
  printer:['printer','printer office','printer and office','office'],
  'cables and converters':['cables and converters','cables converter','cable','converter'],
  cables:['cables and converters','cables converter','cable','converter']
 };
 if(['cables','cables and converters'].includes(key)){
  // Do not classify by description: monitors and other products often list HDMI compatibility.
  if(isMonitor||isSpeaker||isHeadphone||isPowerBank)return false;
  if(/\b(casing|pc case|computer case|mouse|wired earphone|wired earphones|wired headphone|wired headphones|wired headset)\b/.test(cableIdentity))return false;
 }
 const allowed=aliases[key]||[key];
 if(allowed.includes(category))return true;
 const text=' '+sub+' '+normalizeCategoryText(product.name)+' ';
 if(key==='printer'||key==='printer and office')return ['pos terminal','pos'].includes(category)||/\b(printer|scanner|projector|toner|ink cartridge|drum unit|pos terminal|barcode scanner|barcode printer|cash drawer|weight scale|inventory scanner|pos accessories|pos hardware accessories)\b/.test(text);
 if(key==='cables'||key==='cables and converters')return /\b(cable|converter|adapter|docking station|usb hub)\b/.test(text);
 return false;
}
function canonicalBrandName(value){const key=normalizeCategoryText(value);return key==='xpg'?'ADATA':String(value||'').trim();}
function productMatchesBrand(product,brand){return normalizeCategoryText(canonicalBrandName(product.brand))===normalizeCategoryText(canonicalBrandName(brand));}
  const categoryBrandNames=new Set([
 'blissbond','blisbond','hikvision','value top','valutop','dahua','casaing','intel','amd','asus','gigabyte','msi','asrock','biostar','colorful','maxsun','nzxt','supermicro','evga','zotac','sapphire','powercolor','xfx','palit','gainward','inno3d','pny','galax','corsair','cooler master','deepcool','antec','thermaltake','fsp','xpg','silverstone','seasonic','gamdias','lian li','noctua','arctic','id cooling','golden field','kingston','adata','teamgroup','g skill','transcend','lexar','samsung','crucial','apacer','twinmos','western digital','wd','seagate','toshiba','dell','hp','lenovo','apple','microsoft','huawei','acer','razer','logitech','a4tech','rapoo','fantech','redragon','aula','dareu','steelseries','hyperx','baseus','ugreen','anker','orico','vention','xtreme','tp link','tenda','d link','netis','mercusys','mikrotik','ubiquiti','cudy','canon','epson','brother','pantum','xerox','apc','prolink','maxgreen','power guard','kstar','santak','luminous','vertiv','xiaomi','lg','aoc','viewsonic','benq','philips','jbl','sony','edifier','f and d','cp plus','uniview'
].map(value=>normalizeCategoryText(value)));
  window.GalaxyCategoryRules = Object.freeze({
    normalizeCategoryText,
    canonicalBrandName,
    productMatchesBrand,
    productSpeakerSubcategory,
    productIsMonitor,
    productIsPowerDevice,
    productIsSpeaker,
    audioAccessoryCanonicalType,
    productAudioAccessoryType,
    productMatchesAudioSubcategory,
    productIsHeadphoneAccessory,
    productIsPowerBank,
    productMatchesParentCategory,
    productMatchesHomeApplianceSubcategory,
    categoryBrandNames
  });
})();

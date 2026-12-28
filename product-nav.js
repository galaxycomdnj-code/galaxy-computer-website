/* Product-page category navigation.
 * Builds the menu from the same published catalogue fields as the home page,
 * updates nested brand lists as well as simple subcategories, then clones the
 * completed tree for the mobile drawer. */
(() => {
  const nav = document.querySelector('#productPrimaryNav .nav-links');
  const source = document.querySelector('.product-category-source #categoryList');
  if (!nav || !source) return;

  const normalize = value => String(value || '').toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
  const words = value => String(value || '').toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const hasPhrase = (value, phrase) => (' ' + words(value) + ' ').includes(' ' + words(phrase) + ' ');
  const parentAliases = {
    networking:['networking','network'], printer:['printer','printeroffice','printerandoffice'],
    power:['power','powerups','powerandups'], gaming:['gaming'],
    cctv:['cctv','cctvsecurity','cctvandsecurity'],
    cables:['cables','cablesandconverters','cablesconverter'],
    tv:['tv','tvsound','tvandsound'], gadget:['gadget'],
    'phone and tab':['phoneandtab'], 'home appliances':['homeappliances']
  };
  const subAliases = {
    'smart watch':['smartwatch','watch'], headphone:['headphone','headphones','headset'],
    earphone:['earphone','earphones'], earbuds:['earbuds','earbud','airpods','airpod'],
    'ram desktop':['ram'], 'ram laptop':['ram']
  };
  const audioAliases = {
    headphone:['headphone','headphones'], earphone:['earphone','earphones'],
    earbuds:['earbud','earbuds','airpod','airpods'], headset:['headset','headsets','gaming headset'],
    neckband:['neckband','neckbands']
  };
  const audioType = product => {
    const checks = [['neckband',/\bneckbands?\b/],['headset',/\bheadsets?\b/],
      ['headphone',/\bheadphones?\b/],['earphone',/\bearphones?\b/],
      ['earbuds',/\b(earbuds?|airpods?)\b/]];
    const sub = ' ' + words(product.subcategory) + ' ';
    const name = ' ' + words(product.name) + ' ';
    for (const [type, pattern] of checks) if (pattern.test(name)) return type;
    for (const [type, pattern] of checks) if (pattern.test(sub)) return type;
    return '';
  };
  const speakerType = product => {
    const sub = ' ' + words(product.subcategory) + ' ';
    const name = ' ' + words(product.name) + ' ';
    const identity = sub + ' ' + name;
    if (audioType(product)) return '';
    if (/\b(home theater|home theatre)\b/.test(sub)) return 'home theater';
    if (/\bsoundbar\b/.test(sub)) return 'soundbar';
    if (/\bsubwoofer\b/.test(sub)) return 'subwoofer';
    if (/\bportable speaker\b/.test(sub) || (/\bportable\b/.test(name) && /\bspeakers?\b/.test(name))) return 'portable speaker';
    if (/\bbluetooth speaker\b/.test(sub) || /\bspeakers?\b/.test(identity)) return 'bluetooth speaker';
    return '';
  };
  const isSpeakerType = value => ['bluetoothspeaker','portablespeaker','soundbar','subwoofer','hometheater'].includes(normalize(value));
  const isPowerBankProduct = product => /\\b(power bank|powerbank|portable charger)\\b/.test(
    ' ' + words([product.subcategory, product.name, product.description].filter(Boolean).join(' ')) + ' '
  );
  // Keep the Product Page parent matching rules identical to script.js on Home.
  const matchesParent = (product, parent) => {
    const key = words(parent);
    const category = words(product.category);
    const sub = words(product.subcategory);
    const name = words([product.name, product.description].filter(Boolean).join(' '));
    const isSpeaker = Boolean(speakerType(product));
    const isHeadphone = Boolean(audioType(product));
    const combined = ' ' + sub + ' ' + name + ' ';
    const isPowerBank = /\\b(power bank|powerbank|portable charger)\\b/.test(combined);
    const isGamingHeadset = /\\b(gaming headset|gaming headphone|gaming headphones)\\b/.test(combined);
    const isCasing = /\\b(casing|pc case|computer case)\\b/.test(combined);
    const isCable = /\\b(hdmi cable|displayport cable|vga cable|usb cable|type c cable|type-c cable|lan cable|ethernet cable|cable|converter|adapter)\\b/.test(combined);
    const brand = words(product.brand);
    const isBlissbond = brand === 'blissbond' || sub === 'blissbond' || /\\bblissbond\\b/.test(combined);
    const isMonitor = ['monitor','monitors'].includes(category) || ['monitor','monitors'].includes(sub);
    if (key === 'gadget') return category !== 'gaming' && !isSpeaker && !isGamingHeadset && !isCasing &&
      (isHeadphone || isPowerBank || category === 'gadget' ||
       /\\b(smart watch|smartwatch|fitness band|charger|webcam|usb hub|card reader|bluetooth adapter|gaming gadget|smart home|smart plug|smart bulb|streaming device|tv box|portable ssd|mini projector|action camera|tripod|gimbal)\\b/.test(combined));
    if (key === 'gaming') return category === 'gaming' || isGamingHeadset;
    if (key === 'components') return category === 'components' || isCasing || ['ram','storage'].includes(category);
    if (['power','power and ups','power ups'].includes(key)) return !isPowerBank && !isCasing && !isBlissbond &&
      (['power','power and ups','power ups'].includes(category) || /\\b(ups|ips|power supply|voltage stabilizer|avr)\\b/.test(combined));
    if (key === 'accessories') return (['accessories','accessory'].includes(category) || sub === 'accessories') && !isCable &&
      !/\\b(laptop bag|laptop charger|laptop battery|laptop keyboard|laptop display|laptop stand|laptop speaker|laptop cooler|cooling pad)\\b/.test(combined);
    if (['phone and tab','phone tab'].includes(key)) return ['phone','phones','mobile','mobile phone','smartphone','tablet','tab','phone and tab','phone tab'].includes(category) ||
      /\\b(used phone|pre owned phone|pre-owned phone|new phone|feature phone|smartphone|tablet)\\b/.test(combined);
    if (key === 'laptop') return ['laptop','notebook'].includes(category) ||
      /\\b(laptop bag|laptop charger|laptop battery|laptop keyboard|laptop display|laptop stand|laptop speaker|laptop cooler|cooling pad)\\b/.test(combined);
    if (['monitor','monitors'].includes(key)) return isMonitor;
    if (['tv sound','tv and sound'].includes(key)) return isSpeaker;
    const aliases = {
      desktop:['desktop','branded desktop','custom pc','gaming pc','pc'],
      laptop:['laptop','notebook','new laptop','used laptop','gaming laptop','laptop accessories','laptop bag','laptop charger','laptop battery','laptop keyboard','laptop display','laptop stand','laptop speaker','laptop cooler','cooling pad'],
      'phone and tab':['phone','phones','mobile','mobile phone','smartphone','tablet','tab','phone and tab','phone tab','used phone','pre owned phone','new phone','feature phone'],
      components:['components','ram','storage'],
      'printer and office':['printer','printer office','printer and office','office'],
      printer:['printer','printer office','printer and office','office'],
      'cables and converters':['cables and converters','cables converter','cable','converter'],
      cables:['cables and converters','cables converter','cable','converter']
    };
    if (['cables','cables and converters'].includes(key) &&
      /\\b(casing|pc case|computer case|mouse|wired earphone|wired earphones|wired headphone|wired headphones|wired headset)\\b/.test(combined)) return false;
    const accepted = aliases[key] || [key];
    if (accepted.includes(category)) return true;
    if (['printer','printer and office'].includes(key)) return ['pos terminal','pos'].includes(category) ||
      /\\b(printer|scanner|projector|toner|ink cartridge|drum unit|pos terminal|barcode scanner|barcode printer|cash drawer|weight scale|inventory scanner|pos accessories|pos hardware accessories)\\b/.test(combined);
    if (['cables','cables and converters'].includes(key)) return isCable || /\\b(docking station|usb hub)\\b/.test(combined);
    return false;
  };
  const matchesSubcategory = (product, type, parent) => {
    const key = normalize(type);
    if (key === 'tv' || key === 'monitor') return normalize(product.subcategory) === key;
    if (isSpeakerType(type)) return normalize(speakerType(product)) === key;
    const audioKey = Object.keys(audioAliases).find(k => audioAliases[k].some(alias => normalize(alias) === key));
    if (audioKey) return audioType(product) === audioKey;
    const aliases = subAliases[key] || [key];
    const actual = normalize(product.subcategory);
    if (aliases.includes(actual)) return true;
    const searchable = [product.name, product.description, product.subcategory].filter(Boolean).join(' ');
    return aliases.some(alias => hasPhrase(searchable, alias));
  };
  const cleanBrand = brand => String(brand || '').trim() &&
    !['blisbond','blissbond'].includes(normalize(brand));
  const uniqueSorted = values => [...new Set(values.filter(Boolean))]
    .sort((a,b) => a.localeCompare(b, undefined, {sensitivity:'base'}));
  const getGroupName = group => group.querySelector(':scope > .category-item')?.textContent
    .replace(/[+−›]/g, '').trim() || '';
  const getTypeName = group => {
    const button = group.querySelector(':scope > .category-item');
    return (button?.childNodes[0]?.textContent || button?.textContent || '').replace(/[+−›]/g,'').trim();
  };
  const makeAnchor = (label, category, subcategory, brand) => {
    const query = new URLSearchParams();
    if (category) query.set('category', category);
    if (subcategory) query.set('subcategory', subcategory);
    if (brand) query.set('brand', brand);
    return 'index.html?' + query.toString() + '#products';
  };

  let catalogueProducts = [];
  const build = products => {
    catalogueProducts = products;
    let groups = [...source.querySelectorAll(':scope > .category-group')];
    const byKey = new Map(groups.map(group => [normalize(getGroupName(group)), group]));
    const hidden = new Set(['ram','storage','pos','posterminal']);
    uniqueSorted(products.map(p => String(p.category || '').trim())).forEach(label => {
      const key = normalize(label);
      if (!key || hidden.has(key) || byKey.has(key)) return;
      const group = document.createElement('div'); group.className = 'category-group';
      const button = document.createElement('button'); button.type = 'button'; button.className = 'category-item';
      button.append(document.createTextNode(label)); const plus = document.createElement('span'); plus.textContent = '+';
      button.append(plus); const submenu = document.createElement('div'); submenu.className = 'category-submenu';
      group.append(button, submenu); source.append(group); byKey.set(key, group);
    });

    groups = [...source.querySelectorAll(':scope > .category-group')];
    groups.forEach(group => {
      const parent = getGroupName(group);
      const submenu = group.querySelector(':scope > .category-submenu');
      if (!parent || !submenu) return;
      const nestedGroups = [...submenu.querySelectorAll(':scope > .category-nested-group')];
      if (nestedGroups.length) {
        nestedGroups.forEach(nested => {
          const type = getTypeName(nested);
          const brandMenu = nested.querySelector(':scope > .category-submenu');
          if (!type || !brandMenu || normalize(type) === 'laptopaccessories') return;
          const matching = products.filter(product => matchesParent(product, parent) && matchesSubcategory(product, type, parent));
          let brands = uniqueSorted(matching.filter(p => cleanBrand(p.brand)).map(p => String(p.brand).trim()));
          // Processor and Monitor have intentionally curated options on Home.
          if (normalize(type) === 'processor') brands = ['AMD','Intel'];
          if (normalize(type) === 'monitor') brands = uniqueSorted([...brands,'Samsung','LG','Dell','HP','ASUS','Acer','MSI','AOC','ViewSonic','BenQ','Philips','Gigabyte','Value-Top','Hikvision','Dahua','Aptech']);
          // Clear static seed brands even when the published catalogue has none.
          // Keeping stale seed links here was the main source of Home/Product mismatch.
          brandMenu.replaceChildren();
          brands.forEach(brand => {
            if (normalize(type) === 'motherboard') {
              const platformGroup = document.createElement('div'); platformGroup.className = 'category-brand-platform-group';
              const heading = document.createElement('div'); heading.className = 'category-brand-platform-title'; heading.textContent = brand;
              platformGroup.append(heading);
              ['Intel','AMD'].forEach(platform => {
                const a = document.createElement('a'); a.href = '#products'; a.dataset.filter = brand;
                a.dataset.platform = platform; a.textContent = platform; platformGroup.append(a);
              });
              brandMenu.append(platformGroup);
            } else {
              const a = document.createElement('a'); a.href = '#products'; a.dataset.filter = brand; a.textContent = brand;
              if (normalize(type) === 'processor') a.dataset.platform = brand;
              brandMenu.append(a);
            }
          });
        });
        const known = new Set(nestedGroups.map(n => normalize(getTypeName(n))));
        const brandNames = new Set(['blissbond','blisbond','hikvision','value top','valutop','dahua','casaing','intel','amd','asus','gigabyte','msi','asrock','biostar','colorful','maxsun','nzxt','supermicro','evga','zotac','sapphire','powercolor','xfx','palit','gainward','inno3d','pny','galax','corsair','cooler master','deepcool','antec','thermaltake','fsp','xpg','silverstone','seasonic','gamdias','lian li','noctua','arctic','id cooling','golden field','kingston','adata','teamgroup','g skill','transcend','lexar','samsung','crucial','apacer','twinmos','western digital','wd','seagate','toshiba','dell','hp','lenovo','apple','microsoft','huawei','acer','razer','logitech','a4tech','rapoo','fantech','redragon','aula','dareu','steelseries','hyperx','baseus','ugreen','anker','orico','vention','xtreme','tp link','tenda','d link','netis','mercusys','mikrotik','ubiquiti','cudy','canon','epson','brother','pantum','xerox','apc','prolink','maxgreen','power guard','kstar','santak','luminous','vertiv','xiaomi','lg','aoc','viewsonic','benq','philips','jbl','sony','edifier','f and d','cp plus','uniview'].map(normalize));
        const extras = uniqueSorted(products.filter(p => matchesParent(p, parent))
          .map(p => String(p.subcategory || '').trim())
          .filter(value => {
            const valueKey = words(value);
            if (!value || known.has(normalize(value)) || brandNames.has(valueKey)) return false;
            if (['power','power and ups','power ups'].includes(words(parent)) &&
              ['power supply','power bank','portable charger','blissbond','blisbond'].includes(valueKey)) return false;
            return true;
          }));
        extras.forEach(value => {
          if (words(parent) === 'gadget' && ['speaker','bluetooth speaker','portable speaker','home theater','home theatre','soundbar','subwoofer'].includes(words(value))) return;
          const a = document.createElement('a'); a.href = '#products'; a.className = 'category-dynamic-subcategory'; a.textContent = value; submenu.append(a);
        });
        return;
      }

      const values = new Map();
      const parentKey = words(parent);
      const allowedValue = value => {
        const valueKey = words(value);
        if (brandNames.has(valueKey)) return false;
        if (parentKey === 'gadget') return !['speaker','bluetooth speaker','portable speaker','home theater','home theatre','soundbar','subwoofer','charger'].includes(valueKey);
        if (['tv sound','tv and sound'].includes(parentKey)) return ['speaker','speakers','bluetooth speaker','portable speaker','home theater','home theatre','soundbar','subwoofer'].includes(valueKey);
        if (parentKey.includes('cables') && parentKey.includes('converters')) return !['power supply','power supplies'].includes(valueKey);
        if (['power','power and ups','power ups'].includes(parentKey)) return !['power bank','powerbank','portable charger','power supply','blissbond','blisbond'].includes(valueKey);
        return true;
      };
      submenu.querySelectorAll(':scope > a').forEach(a => {
        const value = a.textContent.trim();
        if (value && allowedValue(value)) values.set(normalize(value), value);
      });
      products.forEach(product => {
        if (['tv sound','tv and sound'].includes(parentKey)) {
          if (!speakerType(product)) return;
          const value = speakerType(product).replace(/\\b\\w/g, c => c.toUpperCase());
          values.set(normalize(value), value);
          return;
        }
        if (!matchesParent(product, parent)) return;
        const value = String(product.subcategory || '').trim();
        if (value && allowedValue(value) && !values.has(normalize(value))) values.set(normalize(value), value);
        if (parentKey === 'gadget' && isPowerBankProduct(product) && !values.has('powerbank')) values.set('powerbank','Power Bank');
      });
      submenu.replaceChildren();
      [...values.values()].sort((a,b) => a.localeCompare(b, undefined, {sensitivity:'base'})).forEach(value => {
        const a = document.createElement('a'); a.href = '#products'; a.textContent = value; submenu.append(a);
      });
    });
  };

  const renderDesktop = () => {
    nav.querySelectorAll('.nav-category').forEach(wrapper => {
      const link = wrapper.querySelector(':scope > a[data-nav-category]');
      if (link) { const dropdown = wrapper.querySelector(':scope > .nav-category-dropdown'); if (dropdown) dropdown.remove(); wrapper.parentNode.insertBefore(link, wrapper); wrapper.remove(); }
    });
    nav.querySelectorAll('a[data-nav-category]').forEach(link => {
      const group = [...source.querySelectorAll(':scope > .category-group')].find(item =>
        [normalize(link.dataset.navCategory), normalize(link.textContent)].includes(normalize(getGroupName(item))) ||
        (parentAliases[normalize(link.dataset.navCategory)] || []).includes(normalize(getGroupName(item))));
      const menu = group?.querySelector(':scope > .category-submenu');
      if (!menu) return;
      const wrapper = document.createElement('div'); wrapper.className = 'nav-category';
      link.parentNode.insertBefore(wrapper, link); wrapper.append(link);
      link.setAttribute('aria-haspopup','true'); link.setAttribute('aria-expanded','false');
      const dropdown = document.createElement('div'); dropdown.className = 'nav-category-dropdown';
      dropdown.setAttribute('aria-label', link.textContent.trim() + ' subcategories');
      [...menu.querySelectorAll(':scope > a, :scope > .category-nested-group')].forEach(item => {
        if (item.classList.contains('category-nested-group')) {
          const type = getTypeName(item); if (!type) return;
          const nested = document.createElement('div'); nested.className = 'nav-category-nested';
          const option = document.createElement('a'); option.className = 'nav-category-type-link';
          option.href = makeAnchor(link.textContent.trim(), link.textContent.trim(), type); option.textContent = type + '  ›';
          nested.append(option);
          const sourceBrands = item.querySelector(':scope > .category-submenu');
          if (sourceBrands) {
            const brands = document.createElement('div'); brands.className = 'nav-category-brand-dropdown';
            brands.setAttribute('aria-label', type + ' brands');
            [...sourceBrands.querySelectorAll(':scope > a')].forEach(sourceBrand => {
              const name = sourceBrand.textContent.trim(); if (!cleanBrand(name)) return;
              const a = document.createElement('a'); a.href = makeAnchor(link.textContent.trim(), link.textContent.trim(), type, name);
              a.textContent = name; brands.append(a);
            });
            if (brands.childElementCount) {
              const all = document.createElement('a');
              all.href = makeAnchor(link.textContent.trim(), link.textContent.trim(), type);
              all.textContent = 'All ' + type;
              brands.prepend(all);
              nested.append(brands);
            }
          }
          dropdown.append(nested);
        } else {
          const value = item.textContent.trim(); if (!value) return;
          const matches = catalogueProducts.filter(product =>
            matchesParent(product, link.dataset.navCategory || link.textContent) &&
            matchesSubcategory(product, value, link.dataset.navCategory || link.textContent) &&
            cleanBrand(product.brand)
          );
          const brands = uniqueSorted(matches.map(product => String(product.brand).trim()));
          if (!brands.length) {
            const a = document.createElement('a'); a.href = makeAnchor(link.textContent.trim(), link.textContent.trim(), value);
            a.textContent = value; dropdown.append(a); return;
          }
          const nested = document.createElement('div'); nested.className = 'nav-category-nested nav-category-dynamic-brands';
          const option = document.createElement('a'); option.className = 'nav-category-type-link';
          option.href = makeAnchor(link.textContent.trim(), link.textContent.trim(), value); option.textContent = value + '  ›';
          const brandMenu = document.createElement('div'); brandMenu.className = 'nav-category-brand-dropdown';
          brandMenu.setAttribute('aria-label', value + ' brands');
          const all = document.createElement('a');
          all.href = makeAnchor(link.textContent.trim(), link.textContent.trim(), value);
          all.textContent = 'All ' + value;
          brandMenu.append(all);
          brands.forEach(brand => {
            const a = document.createElement('a'); a.href = makeAnchor(link.textContent.trim(), link.textContent.trim(), value, brand);
            a.textContent = brand; brandMenu.append(a);
          });
          brandMenu.classList.toggle('has-many-brands', brands.length >= 8);
          nested.append(option, brandMenu); dropdown.append(nested);
        }
      });
      dropdown.classList.toggle('has-many-items', dropdown.children.length >= 8);
      dropdown.querySelectorAll('.nav-category-brand-dropdown').forEach(brands => {
        brands.classList.toggle('has-many-brands', brands.querySelectorAll(':scope > a').length >= 8);
      });
      // Brand flyouts must work on click as well as hover (touchscreens and trackpads).
      dropdown.querySelectorAll('.nav-category-nested').forEach(nested => {
        const flyout = nested.querySelector(':scope > .nav-category-brand-dropdown');
        const trigger = nested.querySelector(':scope > .nav-category-type-link');
        if (!flyout || !trigger) return;
        trigger.setAttribute('aria-haspopup', 'true');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.addEventListener('click', event => {
          event.preventDefault();
          const open = !nested.classList.contains('is-open');
          dropdown.querySelectorAll('.nav-category-nested.is-open').forEach(other => {
            if (other !== nested) {
              other.classList.remove('is-open');
              other.querySelector(':scope > .nav-category-type-link')?.setAttribute('aria-expanded', 'false');
            }
          });
          nested.classList.toggle('is-open', open);
          trigger.setAttribute('aria-expanded', String(open));
        });
      });
      wrapper.append(dropdown);
      link.addEventListener('click', event => {
        event.preventDefault();
        const open = !wrapper.classList.contains('is-open');
        nav.querySelectorAll('.nav-category.is-open').forEach(other => { if (other !== wrapper) other.classList.remove('is-open'); });
        wrapper.classList.toggle('is-open', open); link.setAttribute('aria-expanded', String(open));
      });
      const align = () => {
        const rect = wrapper.getBoundingClientRect();
        wrapper.classList.toggle('menu-align-right', rect.left + Math.max(dropdown.offsetWidth, dropdown.scrollWidth, 260) > document.documentElement.clientWidth - 8);
      };
      wrapper.addEventListener('mouseenter', align); wrapper.addEventListener('focusin', align);
      dropdown.querySelectorAll('.nav-category-nested').forEach(nested => {
        nested.addEventListener('mouseenter', () => {
          const flyout = nested.querySelector(':scope > .nav-category-brand-dropdown'); if (!flyout) return;
          requestAnimationFrame(() => {
            const rect = nested.getBoundingClientRect();
            flyout.classList.toggle('opens-left', rect.right + Math.max(flyout.offsetWidth, 220) + 12 > document.documentElement.clientWidth);
          });
        });
      });
    });
  };

  const initMobileDrawer = () => {
    const mobileTrigger = document.getElementById('openCategoriesMobileProduct');
    const bottomTrigger = document.getElementById('mobileMenuOpen');
    const menuToggle = document.querySelector('.product-page .menu-toggle');
    const overlay = document.createElement('div'); overlay.className = 'category-overlay'; overlay.id = 'productCategoryOverlay';
    overlay.setAttribute('aria-hidden','true');
    const drawer = document.createElement('aside'); drawer.className = 'category-drawer';
    drawer.id = 'productCategoryDrawer'; drawer.setAttribute('aria-label','Product categories'); drawer.setAttribute('aria-hidden','true');
    const head = document.createElement('div'); head.className = 'category-head';
    const heading = document.createElement('h3'); heading.textContent = 'Browse Categories';
    const close = document.createElement('button'); close.type = 'button'; close.setAttribute('aria-label','Close categories'); close.textContent = '×';
    head.append(heading,close);
    const search = document.createElement('input'); search.id = 'productCategorySearch'; search.type = 'search';
    search.placeholder = 'Search categories...'; search.setAttribute('aria-label','Search categories');
    const list = source.cloneNode(true); list.removeAttribute('id'); list.id = 'productCategoryDrawerList';
    drawer.append(head,search,list); document.body.append(overlay,drawer);
    const setOpen = open => {
      drawer.classList.toggle('active',open); overlay.classList.toggle('active',open);
      drawer.setAttribute('aria-hidden',String(!open)); overlay.setAttribute('aria-hidden',String(!open));
      if (mobileTrigger) mobileTrigger.setAttribute('aria-expanded',String(open));
      if (menuToggle) { menuToggle.setAttribute('aria-expanded',String(open)); menuToggle.setAttribute('aria-label',open?'Close menu':'Open menu'); }
      document.body.classList.toggle('category-drawer-open',open); if (open) search.focus();
    };
    const toggle = () => setOpen(!drawer.classList.contains('active'));
    mobileTrigger?.addEventListener('click',toggle); bottomTrigger?.addEventListener('click',toggle); menuToggle?.addEventListener('click',toggle);
    close.addEventListener('click',()=>setOpen(false)); overlay.addEventListener('click',()=>setOpen(false));
    document.addEventListener('keydown',event=>{if(event.key==='Escape')setOpen(false);});
    list.addEventListener('click',event=>{
      const button = event.target.closest('.category-item');
      if (button) {
        const submenu = button.nextElementSibling;
        if (submenu?.classList.contains('category-submenu')) {
          const opened = submenu.classList.toggle('open'); button.setAttribute('aria-expanded',String(opened));
          const plus = button.querySelector('span'); if (plus) plus.textContent = opened ? '−' : '+';
        }
        return;
      }
      if (event.target.closest('a')) setOpen(false);
    });
    search.addEventListener('input',()=>{
      const q = search.value.trim().toLowerCase();
      list.querySelectorAll('.category-group,.category-nested-group').forEach(group=>{
        const match = !q || group.textContent.toLowerCase().includes(q); group.hidden = !match;
        if (match && q) group.querySelectorAll('.category-submenu').forEach(menu=>menu.classList.add('open'));
      });
    });
  };

  const SUPABASE_URL = 'https://wfuvzfiwnpbgbzzeygei.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_FMsWzO2LqaTzM8tem94M2w_i3HhnWHR';
  fetch(SUPABASE_URL + '/rest/v1/products?select=category,subcategory,brand,name,description&is_published=eq.true&limit=5000', {
    headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }
  }).then(response => response.ok ? response.json() : [])
    .then(products => {
      if (Array.isArray(products)) build(products);
      renderDesktop();
      initMobileDrawer();
    }).catch(error => {
      console.warn('Published category catalogue could not be loaded; using static categories.', error);
      renderDesktop(); initMobileDrawer();
    });
})();

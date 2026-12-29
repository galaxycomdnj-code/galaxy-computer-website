/* Product-page category navigation.
 * Builds the menu from the same published catalogue fields as the home page,
 * updates nested brand lists as well as simple subcategories, then clones the
 * completed tree for the mobile drawer. */
(() => {
  const categoryRules = window.GalaxyCategoryRules;
  if (!categoryRules) { console.error('Galaxy category rules did not load on the product page.'); return; }
  const nav = document.querySelector('#productPrimaryNav .nav-links');
  const source = document.querySelector('.product-category-source #categoryList');
  if (!nav || !source) return;
  const productMatchesBrand = categoryRules.productMatchesBrand;
  const normalize = value => String(value || '').toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
  const words = value => String(value || '').toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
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
  const audioType = product => categoryRules.productAudioAccessoryType(product);
  const speakerType = product => categoryRules.productSpeakerSubcategory(product).toLowerCase();
  const isSpeakerType = value => ['bluetoothspeaker','portablespeaker','soundbar','subwoofer','hometheater'].includes(normalize(value));
  const isPowerBankProduct = product => categoryRules.productIsPowerBank(product);
  const matchesParent = (product, parent) => categoryRules.productMatchesParentCategory(product, parent);
  // Exact equivalent of Home Page refreshDesktopCategoryDropdowns() brand filtering.
  const matchesSubcategory = (product, type, parent) => {
    const normalizeHome = categoryRules.normalizeCategoryText;
    const typeKey = normalizeHome(type);
    const parentKey = normalizeHome(parent);
    const parentAliasesHome = {
      networking:['networking','network'],
      'printer and office':['printer and office','printer office','printer'],
      'power and ups':['power and ups','power ups','power'],
      gaming:['gaming'],
      'cctv and security':['cctv and security','cctv security','cctv'],
      'cables and converters':['cables and converters','cables converter','cables'],
      'tv and sound':['tv and sound','tv sound','tv'],
      gadget:['gadget']
    };
    const acceptedParents = parentAliasesHome[parentKey] || [parentKey];
    const categoryKey = normalizeHome(product.category);
    const parentMatch = categoryRules.productMatchesParentCategory(product,parent) || acceptedParents.includes(categoryKey);
    if (!parentMatch) return false;
    const subAliases = {
      'smart watch':['smart watch','smartwatch','watch'],
      headphone:['headphone','headphones','headset'],
      earphone:['earphone','earphones'],
      earbuds:['earbuds','earbud','airpods','airpod']
    };
    const acceptedSubs = subAliases[typeKey] || [typeKey];
    const speakerFilters = ['bluetooth speaker','portable speaker','subwoofer','soundbar','home theater'];
    const actualSub = normalizeHome(product.subcategory);
    const nameKey = normalizeHome([product.name,product.description].filter(Boolean).join(' '));
    const subMatch = speakerFilters.includes(typeKey)
      ? categoryRules.productIsSpeaker(product) && normalizeHome(categoryRules.productSpeakerSubcategory(product)) === typeKey
      : categoryRules.audioAccessoryCanonicalType(typeKey)
        ? categoryRules.productMatchesAudioSubcategory(product,typeKey)
        : acceptedSubs.includes(actualSub);
    return subMatch && Boolean(String(product.brand || '').trim());
  };
  const cleanBrand = brand => String(brand || '').trim() &&
    !['blisbond','blissbond'].includes(normalize(brand));
  const uniqueSorted = values => [...new Set(values.filter(Boolean))]
    .sort((a,b) => a.localeCompare(b));
  const getGroupName = group => group.querySelector(':scope > .category-item')?.textContent
    .replace(/[+−›]/g, '').trim() || '';
  const getTypeName = group => {
    const button = group.querySelector(':scope > .category-item');
    return (button?.childNodes[0]?.textContent || button?.textContent || '').replace(/[+−›]/g,'').trim();
  };
  const makeAnchor = (label, category, subcategory, brand, platform) => {
    const query = new URLSearchParams();
    if (category) query.set('category', category);
    if (subcategory) query.set('subcategory', subcategory);
    if (brand) query.set('brand', brand);
    if (platform) query.set('platform', platform);
    return 'index.html?' + query.toString() + '#products';
  };

  let catalogueProducts = [];
const brandNames = categoryRules.categoryBrandNames;
  const build = products => {
    catalogueProducts = products;
    let groups = [...source.querySelectorAll(':scope > .category-group')];
    const byKey = new Map(groups.map(group => [normalize(getGroupName(group)), group]));
    const hidden = new Set(['ram','storage','pos','posterminal','ips','ups']);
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
      if (normalize(parent) === 'homeappliances') {
        const sectionGroups = [...submenu.querySelectorAll(':scope > .category-section-group')];
        if (sectionGroups.length) {
          sectionGroups.forEach(section => {
            const sectionMenu = section.querySelector(':scope > .category-section-submenu');
            const applianceItems = [...(sectionMenu?.querySelectorAll(':scope > .home-appliance-subcategory-group') || [])];
            applianceItems.forEach(item => {
              const type = getTypeName(item);
              const brandMenu = item.querySelector(':scope > .category-submenu');
              if (!type || !brandMenu) return;
              const brands = uniqueSorted(products
                .filter(product => matchesParent(product, parent) &&
                  categoryRules.productMatchesHomeApplianceSubcategory(product, type) &&
                  cleanBrand(product.brand))
                .map(product => String(product.brand || '').trim()));
              brandMenu.replaceChildren();
              brands.forEach(brand => {
                const a = document.createElement('a');
                a.href = makeAnchor('Home Appliances', parent, type, brand);
                a.dataset.filter = brand;
                a.textContent = brand;
                brandMenu.append(a);
              });
            });
          });
          return;
        }
      }
      let nestedGroups = [...submenu.querySelectorAll(':scope > .category-nested-group')];
      if (normalize(parent) === 'homeappliances' && !nestedGroups.length) {
        const applianceProducts = products.filter(product => {
          const category = categoryRules.normalizeCategoryText(product.category);
          return ['home appliances','home appliance','appliances'].includes(category) || matchesParent(product, parent);
        });
        const types = uniqueSorted(applianceProducts.map(product => String(product.subcategory || '').trim()).filter(Boolean));
        types.forEach(type => {
          const nested = document.createElement('div'); nested.className = 'category-nested-group';
          const button = document.createElement('button'); button.type = 'button'; button.className = 'category-item category-nested-item';
          button.append(document.createTextNode(type)); const plus = document.createElement('span'); plus.textContent = '+';
          button.append(plus); const brandMenu = document.createElement('div'); brandMenu.className = 'category-submenu category-nested-submenu';
          nested.append(button, brandMenu); submenu.append(nested);
        });
        nestedGroups = [...submenu.querySelectorAll(':scope > .category-nested-group')];
      }
      if (nestedGroups.length) {
        nestedGroups.forEach(nested => {
          const type = getTypeName(nested);
          const brandMenu = nested.querySelector(':scope > .category-submenu');
          if (!type || !brandMenu || normalize(type) === 'laptopaccessories') return;
          // Match Home Page's nested brand rules exactly:
          // Processor is curated; Monitor includes its curated brand list;
          // all other nested subcategories use exact published subcategory matching.
          const typeKey = categoryRules.normalizeCategoryText(type);
          const matching = products.filter(product => {
            if (!matchesParent(product, parent)) return false;
            if (typeKey === 'monitor') {
              return ['monitor','monitors'].includes(categoryRules.normalizeCategoryText(product.category)) ||
                ['monitor','monitors'].includes(categoryRules.normalizeCategoryText(product.subcategory));
            }
            return categoryRules.normalizeCategoryText(product.subcategory) === typeKey;
          });
          let brands = uniqueSorted(matching.map(p => String(p.brand || '').trim()).filter(Boolean));
          // Processor and Monitor have intentionally curated options on Home.
          if (normalize(type) === 'processor') brands = ['Intel','AMD'];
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
                const a = document.createElement('a'); a.href = makeAnchor(parent, parent, type, brand, platform); a.dataset.filter = brand;
                a.dataset.platform = platform; a.textContent = platform; platformGroup.append(a);
              });
              brandMenu.append(platformGroup);
            } else {
              const a = document.createElement('a'); a.href = makeAnchor(parent, parent, type, brand); a.dataset.filter = brand; a.textContent = brand;
              if (normalize(type) === 'processor') a.dataset.platform = brand;
              brandMenu.append(a);
            }
          });
        });
        const known = new Set(nestedGroups.map(n => normalize(getTypeName(n))));
        // Monitor is a single canonical subcategory. Do not append unrelated
        // catalogue labels (for example Neckband or CPU Cooler) to its flyout.
        const extras = ['monitor','monitors'].includes(normalize(parent)) ? [] : uniqueSorted(products.filter(p => matchesParent(p, parent))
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
          const a = document.createElement('a'); a.href = makeAnchor(parent, parent, value); a.className = 'category-dynamic-subcategory'; a.textContent = value; submenu.append(a);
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
          const value = speakerType(product).replace(/\b\w/g, c => c.toUpperCase());
          values.set(normalize(value), value);
          return;
        }
        if (!matchesParent(product, parent)) return;
        const value = String(product.subcategory || '').trim();
        if (value && allowedValue(value) && !values.has(normalize(value))) values.set(normalize(value), value);
        if (parentKey === 'gadget' && isPowerBankProduct(product) && !values.has('powerbank')) values.set('powerbank','Power Bank');
      });
      submenu.replaceChildren();
      [...values.values()].sort((a,b) => a.localeCompare(b)).forEach(value => {
        const a = document.createElement('a'); a.href = makeAnchor(parent, parent, value); a.textContent = value; submenu.append(a);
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
      const parentLabel = getGroupName(group) || link.dataset.navCategory || link.textContent.trim();
      const wrapper = document.createElement('div'); wrapper.className = 'nav-category';
      link.parentNode.insertBefore(wrapper, link); wrapper.append(link);
      link.setAttribute('aria-haspopup','true'); link.setAttribute('aria-expanded','false');
      const dropdown = document.createElement('div'); dropdown.className = 'nav-category-dropdown';
      dropdown.setAttribute('aria-label', link.textContent.trim() + ' subcategories');
      [...menu.querySelectorAll(':scope > a, :scope > .category-nested-group, :scope > .category-section-group')].forEach(item => {
        if (item.classList.contains('category-section-group')) {
          const sectionButton = item.querySelector(':scope > .category-section-toggle');
          const sectionMenu = item.querySelector(':scope > .category-section-submenu');
          const sectionName = (sectionButton?.childNodes[0]?.textContent || sectionButton?.textContent || '').replace(/[+−›]/g,'').trim();
          if (!sectionName) return;
          const nested = document.createElement('div');
          nested.className = 'nav-category-nested nav-category-home-section';
          const option = document.createElement('a');
          option.className = 'nav-category-type-link';
          option.href = makeAnchor(link.textContent.trim(), parentLabel);
          option.textContent = sectionName;
          nested.append(option);
          const subcategories = document.createElement('div');
          subcategories.className = 'nav-category-brand-dropdown nav-category-home-subcategories';
          subcategories.setAttribute('aria-label', sectionName + ' subcategories');
          [...(sectionMenu?.querySelectorAll(':scope > .home-appliance-subcategory-group') || [])].forEach(subGroup => {
            const subButton = subGroup.querySelector(':scope > .category-item');
            const subName = (subButton?.childNodes[0]?.textContent || subButton?.textContent || '').replace(/[+−›]/g,'').trim();
            if (!subName) return;
            const a = document.createElement('a');
            a.href = makeAnchor(link.textContent.trim(), parentLabel, subName);
            a.textContent = subName;
            subcategories.append(a);
          });
          if (subcategories.childElementCount) nested.append(subcategories);
          dropdown.append(nested);
        } else if (item.classList.contains('category-nested-group')) {
          const type = getTypeName(item); if (!type) return;
          const nested = document.createElement('div'); nested.className = 'nav-category-nested';
          const option = document.createElement('a'); option.className = 'nav-category-type-link';
          option.href = makeAnchor(link.textContent.trim(), parentLabel, type); option.textContent = type;
          nested.append(option);
          const sourceBrands = item.querySelector(':scope > .category-submenu');
          if (sourceBrands) {
            const brands = document.createElement('div'); brands.className = 'nav-category-brand-dropdown';
            brands.setAttribute('aria-label', type + ' brands');
            if (normalize(type) === 'motherboard') {
              ['Intel','AMD'].forEach(platform => {
                const group = document.createElement('div'); group.className = 'nav-category-platform-group';
                const heading = document.createElement('strong'); heading.textContent = platform; group.append(heading);
                const list = document.createElement('div'); list.className = 'nav-category-platform-brands';
                [...sourceBrands.querySelectorAll('.category-brand-platform-group')].forEach(entry => {
                  const name = entry.querySelector('.category-brand-platform-title')?.textContent.trim();
                  const hasPlatform = [...entry.querySelectorAll('a[data-platform]')].some(a => a.dataset.platform === platform);
                  if (!name || !hasPlatform) return;
                  const a = document.createElement('a');
                  a.href = makeAnchor(link.textContent.trim(), parentLabel, type, name, platform);
                  a.textContent = name; list.append(a);
                });
                if (list.childElementCount) { group.append(list); brands.append(group); }
              });
            } else {
              [...sourceBrands.querySelectorAll(':scope > a')].forEach(sourceBrand => {
                const name = sourceBrand.textContent.trim(); if (!name) return;
                const a = document.createElement('a'); a.href = makeAnchor(link.textContent.trim(), parentLabel, type, name);
                a.textContent = name; brands.append(a);
              });
            }
            if (brands.childElementCount) nested.append(brands);
          }
          dropdown.append(nested);
        } else {
          const value = item.textContent.trim(); if (!value) return;
          const matches = catalogueProducts.filter(product =>
            matchesParent(product, parentLabel) &&
            matchesSubcategory(product, value, parentLabel) &&
            cleanBrand(product.brand)
          );
          const brands = [...new Set(matches.map(product => String(product.brand).trim()).filter(Boolean))]
            .sort((a,b) => a.localeCompare(b, undefined, {sensitivity:'base'}));
          if (!brands.length) {
            const a = document.createElement('a'); a.href = makeAnchor(link.textContent.trim(), parentLabel, value);
            a.textContent = value; dropdown.append(a); return;
          }
          const nested = document.createElement('div'); nested.className = 'nav-category-nested nav-category-dynamic-brands';
          const option = document.createElement('a'); option.className = 'nav-category-type-link';
          option.href = makeAnchor(link.textContent.trim(), parentLabel, value); option.textContent = value;
          const brandMenu = document.createElement('div'); brandMenu.className = 'nav-category-brand-dropdown';
          brandMenu.setAttribute('aria-label', value + ' brands');
          brands.forEach(brand => {
            const a = document.createElement('a'); a.href = makeAnchor(link.textContent.trim(), parentLabel, value, brand);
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
          if (!flyout || !flyout.childElementCount) return;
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
  fetch(SUPABASE_URL + '/rest/v1/products?select=id,name,brand,model,platform,description,price,image_url,category,subcategory,stock_status,created_at,is_featured,featured_order,specifications_data,flash_sale_enabled,flash_sale_price,flash_sale_end_at,flash_sale_order,is_published&is_published=eq.true&order=created_at.desc', {
    headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }
  }).then(response => response.ok ? response.json() : [])
    .then(products => {
      if (Array.isArray(products)) build(products);
      renderDesktop();
      initMobileDrawer();
      // The hidden source is only a template. Remove it after desktop/mobile menus
      // have been built so it can never leak into the visible product-page layout.
      source.closest('.product-category-source')?.remove();
    }).catch(error => {
      console.warn('Published category catalogue could not be loaded; using static categories.', error);
      renderDesktop();
      initMobileDrawer();
      source.closest('.product-category-source')?.remove();
    });
})();

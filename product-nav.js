(() => {
  const nav = document.querySelector('#productPrimaryNav .nav-links');
  const source = document.querySelector('.product-category-source #categoryList');
  if (!nav || !source) return;

  const normalize = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
  const categoryAliases = {
    printer: ['printer', 'printeroffice'],
    power: ['power', 'powerups'],
    cctv: ['cctv', 'cctvsecurity'],
    cables: ['cables', 'cablesconverters'],
    tv: ['tv', 'tvsound'],
    'phone and tab': ['phoneandtab']
  };
  const groups = [...source.querySelectorAll(':scope > .category-group')];
  const getGroupName = group => {
    const button = group.querySelector(':scope > .category-item');
    return button?.textContent?.replace(/[+−›]/g, '').trim() || '';
  };

  nav.querySelectorAll('a[data-nav-category]').forEach(link => {
    const linkKeys = new Set([
      normalize(link.dataset.navCategory),
      normalize(link.textContent),
      ...(categoryAliases[link.dataset.navCategory] || []).map(normalize)
    ]);
    const group = groups.find(item => linkKeys.has(normalize(getGroupName(item))));
    const sourceMenu = group?.querySelector(':scope > .category-submenu');
    if (!sourceMenu) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'nav-category';
    link.parentNode.insertBefore(wrapper, link);
    wrapper.append(link);

    const dropdown = document.createElement('div');
    dropdown.className = 'nav-category-dropdown';
    dropdown.setAttribute('aria-label', link.textContent.trim() + ' subcategories');

    [...sourceMenu.querySelectorAll(':scope > a, :scope > .category-nested-group')].forEach(item => {
      if (item.classList.contains('category-nested-group')) {
        const sourceButton = item.querySelector(':scope > .category-item');
        const type = (sourceButton?.childNodes[0]?.textContent || sourceButton?.textContent || '').replace(/[+−]/g, '').trim();
        if (!type || ['blisbond','blissbond'].includes(normalize(type))) return;
        const nested = document.createElement('div');
        nested.className = 'nav-category-nested';
        const typeLink = document.createElement('a');
        typeLink.className = 'nav-category-type-link';
        typeLink.href = 'index.html?category=' + encodeURIComponent(link.textContent.trim()) + '&subcategory=' + encodeURIComponent(type) + '#products';
        typeLink.textContent = type + '  ›';
        nested.append(typeLink);

        const sourceBrands = item.querySelector(':scope > .category-submenu');
        if (sourceBrands) {
          const brands = document.createElement('div');
          brands.className = 'nav-category-brand-dropdown';
          brands.setAttribute('aria-label', type + ' brands');
          [...sourceBrands.querySelectorAll(':scope > a')].forEach(sourceBrand => {
            const brand = document.createElement('a');
            brand.href = 'index.html?category=' + encodeURIComponent(link.textContent.trim()) + '&subcategory=' + encodeURIComponent(type) + '&brand=' + encodeURIComponent(sourceBrand.textContent.trim()) + '#products';
            brand.textContent = sourceBrand.textContent.trim();
            if (['blisbond','blissbond'].includes(normalize(brand.textContent))) return;
            brands.append(brand);
          });
          if (brands.childElementCount) nested.append(brands);
        }
        dropdown.append(nested);
      } else {
        const option = document.createElement('a');
        option.href = 'index.html?category=' + encodeURIComponent(link.textContent.trim()) + '&subcategory=' + encodeURIComponent(item.textContent.trim()) + '#products';
        option.textContent = item.textContent.trim();
        const navKey = normalize(link.dataset.navCategory || link.textContent);
        if (navKey.includes('cables') && navKey.includes('converters') && ['power supply','power supplies'].includes(normalize(option.textContent))) return;
        dropdown.append(option);
      }
    });
    wrapper.append(dropdown);
    dropdown.classList.toggle('has-many-items', dropdown.children.length >= 8);
    dropdown.querySelectorAll('.nav-category-brand-dropdown').forEach(brands => {
      const nested = brands.closest('.nav-category-nested');
      const type = normalize(nested?.querySelector(':scope > .nav-category-type-link')?.textContent || '');
      if (type === 'monitor') brands.querySelectorAll('a').forEach(a => { if (normalize(a.textContent) === 'valutio') a.remove(); });
      brands.classList.toggle('has-many-brands', brands.querySelectorAll('a').length >= 8);
    });
    dropdown.querySelectorAll('.nav-category-nested').forEach(nested => {
      const placeFlyout = () => {
        const flyout = nested.querySelector(':scope > .nav-category-brand-dropdown');
        if (!flyout) return;
        requestAnimationFrame(() => {
          const parentRect = nested.getBoundingClientRect();
          const oldDisplay = flyout.style.display;
          const oldVisibility = flyout.style.visibility;
          if (getComputedStyle(flyout).display === 'none') {
            flyout.style.visibility = 'hidden';
            flyout.style.display = flyout.classList.contains('has-many-brands') ? 'grid' : 'flex';
          }
          const flyoutRect = flyout.getBoundingClientRect();
          const cssWidth = parseFloat(getComputedStyle(flyout).width) || 0;
          const flyoutWidth = Math.max(flyoutRect.width, flyout.offsetWidth, flyout.scrollWidth, cssWidth, 220);
          flyout.style.display = oldDisplay;
          flyout.style.visibility = oldVisibility;
          const openLeft = parentRect.right + flyoutWidth + 12 > document.documentElement.clientWidth;
          flyout.classList.toggle('opens-left', openLeft);
        });
      };
      nested.addEventListener('mouseenter', placeFlyout);
      nested.addEventListener('focusin', placeFlyout);
    });
    const alignCategoryDropdown = () => {
      const rect = wrapper.getBoundingClientRect();
      const viewportWidth = document.documentElement.clientWidth;
      const menuWidth = Math.min(Math.max(dropdown.offsetWidth, dropdown.scrollWidth, 260), viewportWidth - 16);
      wrapper.classList.toggle('menu-align-right', rect.left + menuWidth > viewportWidth - 8);
    };
    wrapper.addEventListener('mouseenter', alignCategoryDropdown);
    wrapper.addEventListener('focusin', alignCategoryDropdown);
  });
})();


  // Populate brand flyouts for simple subcategories from the published catalogue.
  (() => {
    const nav = document.querySelector('#productPrimaryNav .nav-links');
    if (!nav) return;
    const normalize = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
    const words = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const hasPhrase = (value, phrase) => (' ' + words(value) + ' ').includes(' ' + words(phrase) + ' ');
    const audioAliases = {headphone:['headphone','headphones'],earphone:['earphone','earphones'],earbuds:['earbud','earbuds','airpod','airpods'],headset:['headset','headsets','gaming headset'],neckband:['neckband','neckbands']};
    const audioType = product => {
      const checks = [['neckband',/\bneckbands?\b/],['headset',/\bheadsets?\b/],['headphone',/\bheadphones?\b/],['earphone',/\bearphones?\b/],['earbuds',/\b(earbuds?|airpods?)\b/]];
      const sub = ' ' + words(product.subcategory) + ' ', name = ' ' + words(product.name) + ' ';
      for (const [type, pattern] of checks) if (pattern.test(name)) return type;
      for (const [type, pattern] of checks) if (pattern.test(sub)) return type;
      return '';
    };
    const matchesAudioType = (product, requested) => {
      const type = Object.keys(audioAliases).find(key => audioAliases[key].some(alias => normalize(alias) === requested));
      return Boolean(type) && audioType(product) === type;
    };
    const SUPABASE_URL = 'https://wfuvzfiwnpbgbzzeygei.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_FMsWzO2LqaTzM8tem94M2w_i3HhnWHR';
    fetch(SUPABASE_URL + '/rest/v1/products?select=category,subcategory,brand,name,description&is_published=eq.true&limit=5000', {
      headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }
    }).then(response => response.ok ? response.json() : []).then(products => {
      if (!Array.isArray(products)) return;
      const parentAliases = {
        networking:['networking','network'], printer:['printer','printeroffice','printerandoffice'],
        power:['power','powerups','powerandups'], gaming:['gaming'],
        cctv:['cctv','cctvsecurity','cctvandsecurity'], cables:['cables','cablesandconverters','cablesconverter'],
        tv:['tv','tvsound','tvandsound'], gadget:['gadget']
      };
      const speakerTypes = ['bluetoothspeaker','portablespeaker','subwoofer','soundbar','hometheater'];
      const speakerSubcategory = product => {
        const sub = ' ' + words(product.subcategory) + ' ', name = ' ' + words(product.name) + ' ';
        const identity = sub + ' ' + name;
        if (audioType(product)) return '';
        if (/\b(home theater|home theatre)\b/.test(sub)) return 'hometheater';
        if (/\bsoundbar\b/.test(sub)) return 'soundbar';
        if (/\bsubwoofer\b/.test(sub)) return 'subwoofer';
        if (/\bportable speaker\b/.test(sub) || (/\bportable\b/.test(name) && /\b(speaker|speakers)\b/.test(name))) return 'portablespeaker';
        if (/\bbluetooth speaker\b/.test(sub) || /\b(speaker|speakers)\b/.test(identity)) return 'bluetoothspeaker';
        return '';
      };
      const subAliases = {'smartwatch':['smart watch','smartwatch','watch'].map(normalize)};
      nav.querySelectorAll('.nav-category').forEach(wrapper => {
        const link = wrapper.querySelector(':scope > a[data-nav-category]');
        const dropdown = wrapper.querySelector(':scope > .nav-category-dropdown');
        if (!link || !dropdown) return;
        const parent = normalize(link.dataset.navCategory || link.textContent);
        const acceptedParents = parentAliases[parent] || [parent];
        [...dropdown.querySelectorAll(':scope > a')].forEach(option => {
          const type = option.textContent.trim();
          const typeKey = normalize(type);
          const acceptedSubs = subAliases[typeKey] || [typeKey];
          const brands = [...new Set(products.filter(product => {
            const category = normalize(product.category);
            const isTvSound = parent === 'tv';
            const tvSoundProduct = isTvSound && category === 'gadget' && /speaker|soundbar|home theater|home theatre|subwoofer|microphone/.test(words([product.subcategory, product.name, product.description].join(' ')));
            const parentMatch = acceptedParents.includes(category) || tvSoundProduct;
            const actualSub = normalize(product.subcategory);
            const searchable = [product.name, product.description].filter(Boolean).join(' ');
            const speakerCategory = speakerTypes.includes(typeKey);
            const subMatch = speakerCategory
              ? speakerSubcategory(product) === typeKey
              : Object.keys(audioAliases).some(key => audioAliases[key].some(alias => normalize(alias) === typeKey))
                ? matchesAudioType(product, typeKey)
                : acceptedSubs.includes(actualSub) || acceptedSubs.some(sub => hasPhrase(searchable, sub));
            return parentMatch && subMatch && String(product.brand || '').trim() && !['blisbond','blissbond'].includes(normalize(product.brand));
          }).map(product => String(product.brand).trim()))].sort((a,b) => a.localeCompare(b, undefined, {sensitivity:'base'}));
          if (!brands.length) return;
          const nested = document.createElement('div');
          nested.className = 'nav-category-nested nav-category-dynamic-brands';
          const typeLink = document.createElement('a');
          typeLink.className = 'nav-category-type-link';
          typeLink.href = 'index.html?category=' + encodeURIComponent(link.textContent.trim()) + '&subcategory=' + encodeURIComponent(type) + '#products';
          typeLink.textContent = type + '  ›';
          const brandMenu = document.createElement('div');
          brandMenu.className = 'nav-category-brand-dropdown';
          brandMenu.setAttribute('aria-label', type + ' brands');
          brands.forEach(brand => {
            const anchor = document.createElement('a');
            anchor.href = 'index.html?category=' + encodeURIComponent(link.textContent.trim()) + '&subcategory=' + encodeURIComponent(type) + '&brand=' + encodeURIComponent(brand) + '#products';
            anchor.textContent = brand;
            brandMenu.append(anchor);
          });
          nested.append(typeLink, brandMenu);
          option.replaceWith(nested);
        });
        dropdown.querySelectorAll('.nav-category-brand-dropdown').forEach(brands => {
          brands.classList.toggle('has-many-brands', brands.querySelectorAll(':scope > a').length >= 8);
        });
      });
    }).catch(error => console.warn('Category brand menus could not be loaded:', error));
  })();


/* Product page mobile category drawer and menu controls. */
(() => {
  const source = document.querySelector('.product-category-source #categoryList');
  const mobileTrigger = document.getElementById('openCategoriesMobileProduct');
  const bottomMenuTrigger = document.getElementById('mobileMenuOpen');
  const menuToggle = document.querySelector('.product-page .menu-toggle');
  if (!source) return;

  const overlay = document.createElement('div');
  overlay.className = 'category-overlay';
  overlay.id = 'productCategoryOverlay';
  overlay.setAttribute('aria-hidden', 'true');
  const drawer = document.createElement('aside');
  drawer.className = 'category-drawer';
  drawer.id = 'productCategoryDrawer';
  drawer.setAttribute('aria-label', 'Product categories');
  drawer.setAttribute('aria-hidden', 'true');
  const head = document.createElement('div');
  head.className = 'category-head';
  const heading = document.createElement('h3'); heading.textContent = 'Browse Categories';
  const close = document.createElement('button'); close.type = 'button'; close.setAttribute('aria-label','Close categories'); close.textContent = '×';
  head.append(heading,close);
  const search = document.createElement('input'); search.id = 'productCategorySearch'; search.type = 'search'; search.placeholder = 'Search categories...'; search.setAttribute('aria-label','Search categories');
  const list = source.cloneNode(true); list.removeAttribute('id'); list.id = 'productCategoryDrawerList';
  drawer.append(head,search,list);
  document.body.append(overlay,drawer);

  const setOpen = open => {
    drawer.classList.toggle('active',open);
    overlay.classList.toggle('active',open);
    drawer.setAttribute('aria-hidden',String(!open));
    overlay.setAttribute('aria-hidden',String(!open));
    if(mobileTrigger) mobileTrigger.setAttribute('aria-expanded',String(open));
    if(menuToggle){menuToggle.setAttribute('aria-expanded',String(open));menuToggle.setAttribute('aria-label',open?'Close menu':'Open menu');}
    document.body.classList.toggle('category-drawer-open',open);
    if(open) search.focus();
  };
  const toggle = () => setOpen(!drawer.classList.contains('active'));
  mobileTrigger?.addEventListener('click',toggle);
  bottomMenuTrigger?.addEventListener('click',toggle);
  menuToggle?.addEventListener('click',toggle);
  close.addEventListener('click',()=>setOpen(false));
  overlay.addEventListener('click',()=>setOpen(false));
  document.addEventListener('keydown',event=>{if(event.key==='Escape')setOpen(false)});

  list.addEventListener('click',event=>{
    const button=event.target.closest('.category-item');
    if(button){
      const submenu=button.nextElementSibling;
      if(submenu?.classList.contains('category-submenu')){
        submenu.classList.toggle('open');
        button.setAttribute('aria-expanded',String(submenu.classList.contains('open')));
      }
      return;
    }
    const link=event.target.closest('a');
    if(link){setOpen(false);}
  });
  search.addEventListener('input',()=>{
    const q=search.value.trim().toLowerCase();
    list.querySelectorAll('.category-group,.category-nested-group').forEach(group=>{
      const matches=!q||group.textContent.toLowerCase().includes(q);
      group.hidden=!matches;
      if(matches&&q) group.querySelectorAll('.category-submenu').forEach(menu=>menu.classList.add('open'));
    });
  });
})();

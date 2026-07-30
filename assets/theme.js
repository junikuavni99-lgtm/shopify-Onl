(function () {
  const drawer = document.getElementById('cart-drawer');

  function openCart() {
    if (!drawer) return;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function toast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-visible'));
    setTimeout(() => {
      el.classList.remove('is-visible');
      setTimeout(() => el.remove(), 500);
    }, 2600);
  }

  async function refreshCart() {
    const [drawerHtml, cart] = await Promise.all([
      fetch(window.Shopify.routes.root + '?section_id=cart-drawer').then((r) => r.text()).catch(() => null),
      fetch(window.Shopify.routes.root + 'cart.js').then((r) => r.json())
    ]);

    const body = document.getElementById('cart-drawer-body');
    if (body && drawerHtml) {
      const parsed = new DOMParser().parseFromString(drawerHtml, 'text/html');
      const next = parsed.getElementById('cart-drawer-body');
      if (next) body.innerHTML = next.innerHTML;
    }

    document.querySelectorAll('[data-cart-count]').forEach((node) => {
      node.textContent = cart.item_count;
      node.hidden = cart.item_count === 0;
    });
  }

  document.addEventListener('click', async (event) => {
    const open = event.target.closest('[data-cart-open]');
    if (open) {
      event.preventDefault();
      openCart();
      return;
    }

    if (event.target.closest('[data-cart-close]')) {
      closeCart();
      return;
    }

    const add = event.target.closest('[data-quick-add]');
    if (add) {
      event.preventDefault();
      const id = add.getAttribute('data-variant-id');
      if (!id) return;
      add.disabled = true;
      try {
        const res = await fetch(window.Shopify.routes.root + 'cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: [{ id: Number(id), quantity: 1 }] })
        });
        if (!res.ok) throw new Error('add failed');
        add.classList.add('is-added');
        setTimeout(() => add.classList.remove('is-added'), 1400);
        await refreshCart();
        openCart();
      } catch (e) {
        toast('Could not add to cart');
      } finally {
        add.disabled = false;
      }
      return;
    }

    const change = event.target.closest('[data-cart-change]');
    if (change) {
      event.preventDefault();
      const line = change.getAttribute('data-line');
      const quantity = change.getAttribute('data-quantity');
      await fetch(window.Shopify.routes.root + 'cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ line: Number(line), quantity: Number(quantity) })
      });
      await refreshCart();
      return;
    }

    if (event.target.closest('[data-easter-egg]')) {
      toast('🐾 Secret unlocked — use code PAWFECT10 for 10% off');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCart();
  });

  // product form add-to-cart without leaving the page
  document.addEventListener('submit', async (event) => {
    const form = event.target.closest('form[action*="/cart/add"]');
    if (!form) return;
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    if (button) button.disabled = true;
    try {
      const res = await fetch(window.Shopify.routes.root + 'cart/add.js', {
        method: 'POST',
        body: new FormData(form)
      });
      if (!res.ok) throw new Error('add failed');
      await refreshCart();
      openCart();
    } catch (e) {
      toast('Could not add to cart');
    } finally {
      if (button) button.disabled = false;
    }
  });

  // variant switching on the product page
  document.addEventListener('change', (event) => {
    const input = event.target.closest('[data-variant-input]');
    if (!input) return;
    const form = input.closest('form[action*="/cart/add"]');
    if (!form) return;
    const idField = form.querySelector('[name="id"]');
    if (idField) idField.value = input.value;
    const price = form.querySelector('[data-variant-price]');
    if (price) price.textContent = input.getAttribute('data-price');
    const submit = form.querySelector('[type="submit"]');
    if (submit) {
      const available = input.getAttribute('data-available') === 'true';
      submit.disabled = !available;
      submit.textContent = available ? 'Add to cart' : 'Sold out';
    }
  });

  // scroll reveal for story text
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'none';
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  document.querySelectorAll('[data-reveal]').forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(28px)';
    el.style.transition = 'opacity .7s cubic-bezier(.16,1,.3,1) ' + i * 0.05 + 's, transform .7s cubic-bezier(.16,1,.3,1) ' + i * 0.05 + 's';
    observer.observe(el);
  });
})();

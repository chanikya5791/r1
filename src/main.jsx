import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import './store.css';

const usd = cents => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents / 100);
async function response(res) {
  const value = await res.json();
  if (!res.ok) throw new Error(value.error?.message ?? value.message ?? 'Request failed (' + res.status + ')');
  return value;
}

function Storefront() {
  const [path, setPath] = useState(location.pathname);
  const [session, setSession] = useState(null);
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [order, setOrder] = useState(null);
  const [alert, setAlert] = useState('');
  const [busy, setBusy] = useState(false);
  const key = useRef(null);
  const version = useRef(0);
  const go = to => { history.pushState({}, '', to); setAlert(''); setPath(to); };
  useEffect(() => {
    const back = () => {setPath(location.pathname); setAlert('');};
    window.addEventListener('popstate',back);
    return () => window.removeEventListener('popstate',back);
  },[]);
  useEffect(() => {
    if (path !== '/') return;
    let active = true;
    const params = new URLSearchParams({q:query,limit:'50'});
    if (!query) params.delete('q');
    fetch('/api/catalog/products?' + params).then(response).then(data => {if (active) setProducts(data.items);}).catch(err => {if(active) setAlert(err.message);});
    return () => {active=false;};
  },[query,path]);

  useEffect(() => {
    if (!path.startsWith('/orders/') || !session) return;
    const id = path.slice('/orders/'.length);
    let active = true;
    let timer;
    async function tick() {
      try {
        const current = await response(await fetch('/api/orders/orders/' + encodeURIComponent(id), {headers:{authorization:'Bearer ' + session.token}}));
        if (!active) return;
        setOrder(current);
        if (current.status === 'PENDING') timer = setTimeout(tick,400);
      } catch(err) {if(active) setAlert(err.message);}
    }
    tick();
    return () => {active=false;clearTimeout(timer);};
  },[path,session]);

  async function login(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    form.reset();
    setBusy(true);
    try {
      const value=await response(await fetch('/api/users/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)}));
      setSession(value);
      go('/');
    } catch(err) {setAlert(err.message);} finally {setBusy(false);}
  }

  async function placeOrder() {
    if (!session || busy) return;
    if (!key.current) key.current = crypto.randomUUID();
    const checkout = version.current;
    setAlert('');
    setBusy(true);
    try {
      const value = await response(await fetch('/api/orders/orders', {
        method:'POST',headers:{'content-type':'application/json',authorization:'Bearer ' + session.token,'idempotency-key':key.current},
        body:JSON.stringify({items:cart.map(({product,qty}) => ({productId:product.id,quantity:qty}))})
      }));
      if (checkout !== version.current) return;
      key.current = null; setCart([]); setOrder(value); go('/orders/'+value.id);
    } catch(err) {if(checkout===version.current) setAlert(err.message);} finally {setBusy(false);}
  }

  function add(product) {
    key.current = null;
    setCart(current => {
      const row = current.find(item => item.product.id===product.id);
      return row ? current.map(item => item===row ? {...item,qty:Math.min(item.qty+1,product.stock)} : item) : [...current,{product,qty:1}];
    });
  }
  function link(event, to) { if(!event.metaKey && !event.ctrlKey && event.button===0) {event.preventDefault();go(to);} }
  return <main>
    <header><div className="eyebrow">SHOPLITE / STOREFRONT</div><nav>
      <a href="/" onClick={e=>link(e,'/')}>Catalog</a>
      <a href="/cart" data-testid="nav-cart" onClick={e=>link(e,'/cart')}>Cart ({cart.reduce((n,r)=>n+r.qty,0)})</a>
      {session ? <span data-testid="current-user">{session.user.email}</span> : <a href="/login" onClick={e=>link(e,'/login')}>Log in</a>}
      {session && <button disabled={busy} onClick={()=>{version.current++;setSession(null);setOrder(null);setCart([]);key.current=null;go('/');}}>Log out</button>}
    </nav></header>
    {alert && <p role="alert">{alert}</p>}
    {path==='/' && <><h1>Find your next favorite.</h1>
      <label className="search">Search products<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <div className="products">{products.map(product => {
        const qty=cart.find(row=>row.product.id===product.id)?.qty ?? 0;
        return <article key={product.id} data-testid="product-card" data-sku={product.sku}>
          <p>{product.sku}</p><h2>{product.name}</h2><p>{usd(product.priceCents)}</p>
          <p data-testid="product-stock">{product.stock > 0 ? 'In stock' : 'Out of stock'}</p>
          <button disabled={qty>=product.stock} onClick={()=>add(product)}>{qty ? 'Add another ('+qty+')' : 'Add to cart'}</button>
        </article>;
      })}</div></>}
    {path==='/login' && <><h1>Welcome back</h1><form onSubmit={login}><label>Email<input required name="email" type="email" /></label><label>Password<input required name="password" type="password"/></label><button disabled={busy}>Log in</button></form></>}
    {path==='/cart' && <><h1>Your cart</h1>{cart.map(({product,qty})=><p key={product.id} data-testid="cart-line">{product.name} × {qty}</p>)}
      <p data-testid="cart-total">{usd(cart.reduce((sum,{product,qty})=>sum+product.priceCents*qty,0))}</p>
      <button disabled={!cart.length || !session || busy} onClick={placeOrder}>Place order</button>
      {!session && <p>Log in to place an order.</p>}</>}
    {path.startsWith('/orders/') && <><h1>Order confirmation</h1>{order?.id===path.slice('/orders/'.length) && <><p data-testid="order-status">{order.status}</p><p data-testid="order-total">{usd(order.totalCents)}</p><ul>{order.items.map(item=><li key={item.productId}>{item.name} × {item.quantity}</li>)}</ul></>}</>}
  </main>;
}
createRoot(document.getElementById('root')).render(<Storefront/>);

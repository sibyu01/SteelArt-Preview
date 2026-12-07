// Shared browser cart persistence and header count.
export const cart=()=>JSON.parse(localStorage.getItem("steelart-cart")||"[]");
export const save=a=>{localStorage.setItem("steelart-cart",JSON.stringify(a));count()};
export function count(){let n=cart().reduce((s,x)=>s+x.qty,0);document.querySelectorAll(".cart-button span").forEach(x=>x.textContent=n)}

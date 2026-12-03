// Fixed artwork and palettes are shared by editor, snapshot and guest views.
const lotus = '<g fill="none" stroke="#ecc5a3" stroke-width="1.3"><path d="M48 46Q29 31 48 12Q66 31 48 46ZM48 46Q24 47 18 24Q38 24 48 46ZM48 46Q72 47 78 24Q58 24 48 46Z"/><path d="M13 48Q33 60 48 48Q65 60 83 48"/></g>';
const moon = '<path fill="#dedbf3" d="M51 10a17 17 0 1 0 16 24A18 18 0 0 1 51 10Z"/><path fill="#f4d997" d="m23 32 2 6 6 2-6 2-2 6-2-6-6-2 6-2zm51-20 1 4 4 1-4 2-1 4-2-4-4-2 4-1z"/>';
export function palaceStyle(id: string) {
  if (id !== "padma-kunja" && id !== "chandra-mahal") return "";
  const garden = id === "padma-kunja";
  const deep = garden ? "#102e29" : "#151631";
  const silk = garden ? "#416954" : "#494d80";
  const metal = garden ? "#f3ccb1" : "#e0def9";
  const motif = encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 64">'+(garden ? lotus : moon)+'</svg>');
  return `<style>:root{--g:${metal};--line:${metal}}body,main,.stage{background:linear-gradient(160deg,${deep},${silk},${deep});color:#fff6e9}.drape{background:repeating-linear-gradient(96deg,${deep},${silk} 13%,${deep} 29%)}.plaque,.card,.jalsa,.seal{background:radial-gradient(ellipse at top,${silk},${deep} 85%)}.card,.plaque{border-color:${metal};border-radius:${garden?'48% 48% 18px 18px / 40px 40px 18px 18px':'64px 8px 64px 8px'}}.block>h2:before{content:"";display:block;margin:0 auto;width:70px;height:46px;background:center/contain no-repeat url("data:image/svg+xml,${motif}")}.gold,.name{color:${metal}}.sky:after{content:"";position:absolute;inset:0;pointer-events:none;background:${garden?'linear-gradient(0deg,#194b3680,transparent 65%)':'linear-gradient(180deg,#33265c70,transparent 70%)'}}</style>`;
}

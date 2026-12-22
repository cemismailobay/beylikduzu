// Panel cizimleri (elle, SVG). renk: RGBA, ozellik: R puruz, G metal, B yukseklik(.5=duz), A ayni maske
const {chromium}=require('../../node_modules/playwright');
const f1=v=>(+v).toFixed(1);let MAP=(x,y)=>[x,y];
function yol(p,kapali=true,g=1){p=p.map(q=>MAP(...q));const n=p.length,P=i=>kapali?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];let s=`M${f1(p[0][0])} ${f1(p[0][1])}`;for(let i=0;i<(kapali?n:n-1);i++){const a=P(i-1),b=P(i),c=P(i+1),d=P(i+2),k=g/6;s+=`C${f1(b[0]+(c[0]-a[0])*k)} ${f1(b[1]+(c[1]-a[1])*k)} ${f1(c[0]-(d[0]-b[0])*k)} ${f1(c[1]-(d[1]-b[1])*k)} ${f1(c[0])} ${f1(c[1])}`}return s+(kapali?'Z':'')}
const duz=p=>'M'+p.map(q=>MAP(...q)).map(q=>f1(q[0])+' '+f1(q[1])).join('L')+'Z';
// katman: [yol, renk, puruz, metal, yukseklik, ek]
const L=[];const al=(d,c,r=.4,m=0,h=.5,e='')=>L.push({d,c,r,m,h,e});const ci=(d,w,c,r=.6,m=0,h=.3,e='')=>L.push({d,c,r,m,h,e,w});
const hx=v=>Math.round(Math.max(0,Math.min(1,v))*255);let DEF='';
const svg=(W,H,vb,oz)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vb}" style="display:block"><defs>${DEF}</defs>`+L.map(l=>{if(l.raw)return oz?(l.oz||''):l.raw;const c=oz?`rgb(${hx(l.r)},${hx(l.m)},${hx(l.h)})`:l.c;return `<path d="${l.d}" ${l.w?`fill="none" stroke="${c}" stroke-width="${l.w}" stroke-linecap="round" stroke-linejoin="round"`:`fill="${c}"`} ${l.e}/>`}).join('')+'</svg>';
const SIYAH='#0a0b0d',CAM='#0d1418',CIZ='#1a1c1f',PL='#17181a';
const OUT=[];const kaydet=(ad,W,H,vb)=>{OUT.push([ad,W,H,svg(W,H,vb,0),svg(W,H,vb,1)]);L.length=0;DEF=''};
/* ---- YAN: x=(L+2.3)*1000, y=(1.6-z)*1000 ; alt yari sol taraf */
for(const sag of[1,0]){MAP=(l,z)=>[(l+2.3)*1000,(1.6-z)*1000+(sag?0:1600)];
const D=[[-1.229,1.06],[-1.207,1.157],[-1.178,1.24],[-1.143,1.303],[-1.07,1.345],[-.9,1.374],[-.72,1.39],[-.5,1.399],[-.294,1.4],[-.1,1.389],[.1,1.362],[.34,1.305],[.547,1.222],[.655,1.155],[.82,1.028],[.93,.937],[1.012,.867]],Al=[[.98,.86],[.7,.891],[.337,.931],[-.294,.99],[-.792,1.025],[-1.2,1.05]];
al(yol(D,false)+yol(Al,false).replace('M','L')+'Z',SIYAH,.3,0,.45);
al(yol([[-1.198,1.075],[-1.175,1.16],[-1.147,1.236],[-1.114,1.293],[-1.05,1.325],[-.9,1.353],[-.7,1.369],[-.445,1.377]],false)+yol([[-.436,1.37],[-.42,1.28],[-.388,1.12],[-.366,1.012],[-.6,1.031],[-.792,1.043]],false).replace('M','L')+'Z',CAM,.03,0,.42);
al(yol([[-.268,1.379],[-.1,1.368],[.1,1.341],[.33,1.285],[.53,1.203],[.625,1.143]],false)+yol([[.636,1.125],[.665,1.05],[.7,.93],[.68,.914],[.34,.95],[-.05,.985],[-.155,.994],[-.17,1.01]],false).replace('M','L')+'Z',CAM,.03,0,.42);
al(yol([[.678,1.112],[.8,1.012],[.93,.905],[.925,.885],[.735,.905],[.708,.99]],true,.5),CAM,.03,0,.44);
ci(yol([[-1.222,1.05],[-.792,1.02],[-.294,.985],[.337,.926],[.7,.886],[.995,.856]],false),13,'#1d1e20',.5,0,.6);
ci(yol([[-1.222,1.0565],[-.792,1.0265],[-.294,.9915],[.337,.9325],[.7,.8925],[.99,.862]],false),2,'#4a4d50',.3,0,.6);
const KA=[[-.6,1.44],[-.785,1.432],[-1.0,1.41],[-1.12,1.383],[-1.178,1.335],[-1.211,1.265],[-1.258,1.158],[-1.297,1.062],[-1.288,.948],[-1.27,.86],[-1.25,.81],[-1.19,.745],[-1.08,.675],[-.985,.6],[-.922,.494],[-.892,.4],[-.872,.35],[-.827,.334],[-.6,.331],[-.249,.327],[.2,.318],[.68,.309],[.738,.318],[.757,.37],[.762,.45],[.76,.664],[.775,.79],[.783,.86],[.765,.892],[.72,.94]],KU=[[-.6,1.44],[-.492,1.445],[-.193,1.44],[.118,1.403],[.3,1.355],[.447,1.302],[.58,1.245],[.655,1.175]];
ci(yol(KA,false),4.5,CIZ);ci(yol(KU,false),4.5,CIZ);ci(yol([[-.354,1.43],[-.34,1.25],[-.292,1.06],[-.252,.985],[-.25,.936],[-.25,.87],[-.25,.796],[-.253,.675],[-.25,.511],[-.249,.327]],false),4.5,CIZ);
ci(yol([[-1.762,.77],[-1.71,.764],[-1.651,.744],[-1.544,.704],[-1.422,.65]],false),4,CIZ);ci(yol([[1.471,.619],[1.596,.669],[1.707,.715]],false),4,CIZ);
for(const [x,z,e] of[[-1.09,.934,1],[-.115,.874,1]]){const K=(a)=>a.map(([p,q])=>[x+p*e,z+q]);al(yol(K([[-.108,.0],[-.1,.034],[-.06,.041],[.02,.032],[.085,.006],[.095,-.006],[.07,-.024],[.0,-.037],[-.07,-.039],[-.1,-.025]])),'#101113',.35,0,.3);al(yol(K([[-.092,.006],[-.085,.03],[-.05,.034],[.02,.025],[.078,.004],[.0,.001]])),'#2a2c2f',.28,0,.72);ci(yol(K([[-.09,-.001],[0,-.004],[.08,-.002]]),false),3,'#050506',.6,0,.3)}
{const [x,y]=MAP(.878,.763);L.push({raw:`<rect x="${x-46}" y="${y-17}" width="92" height="34" rx="9" fill="#8d8f8c"/><rect x="${x-41}" y="${y-13}" width="82" height="26" rx="7" fill="#e6e2d6"/><path d="M${x-30} ${y-6}h60M${x-30} ${y}h60M${x-30} ${y+6}h60" stroke="#c9c3b2" stroke-width="2"/>`,oz:`<rect x="${x-46}" y="${y-17}" width="92" height="34" rx="9" fill="rgb(20,0,150)"/>`})}
if(sag){const [x,y]=MAP(-1.516,.873);L.push({raw:`<ellipse cx="${x}" cy="${y}" rx="76" ry="75" fill="none" stroke="${CIZ}" stroke-width="3.5"/>`,oz:`<ellipse cx="${x}" cy="${y}" rx="76" ry="75" fill="none" stroke="rgb(140,0,80)" stroke-width="4"/>`})}
al(duz([[-.98,.236],[.99,.236],[.99,.1],[-.98,.1]]),'#0c0d0e',.9);}
kaydet('yan',4600,3200,'0 0 4600 3200');
/* ---- UST: x=a*1000+20 , y=(2.4-L)*1000 */
MAP=(a,l)=>[a*1000+20,(2.4-l)*1000];
{const U=[[-.02,.405],[.2,.398],[.42,.352],[.5,.322]],Y=[[.532,.315],[.568,.42],[.61,.585],[.655,.82],[.688,1.04],[.69,1.17]],B=[[.665,1.215],[.55,1.318],[.362,1.408],[.125,1.443],[-.02,1.447]];
al(yol(U,false)+yol(Y,false).replace('M','L')+yol(B,false).replace('M','L')+'Z',SIYAH,.3,0,.46);
al(yol([[-.02,.43],[.2,.423],[.41,.378],[.49,.35]],false)+yol([[.515,.355],[.55,.47],[.592,.63],[.632,.84],[.658,1.03]],false).replace('M','L')+yol([[.655,1.09],[.55,1.215],[.362,1.315],[.125,1.355],[-.02,1.36]],false).replace('M','L')+'Z',CAM,.03,0,.44);
al(yol([[-.02,1.375],[.125,1.37],[.362,1.33],[.55,1.23],[.672,1.1]],false)+yol([[.685,1.165],[.66,1.21],[.55,1.312],[.362,1.402],[.125,1.437],[-.02,1.441]],false).replace('M','L')+'Z',PL,.7,0,.42);
for(const x of[.12,.34,.5])ci(yol([[x,1.42-x*x*.45],[x+.02,1.36-x*x*.45]],false),2.5,'#060607',.7);
ci(yol([[.02,1.30],[.25,1.285],[.5,1.19],[.6,1.1]],false),13,'#08090a',.5,0,.72);ci(yol([[.06,1.385],[.28,1.30]],false),14,'#111214',.45,0,.74);
al(duz([[-.02,.425],[.1,.42],[.1,.49],[.07,.52],[-.02,.525]]),'#050607',.25,0,.44);
ci(yol([[.7,1.15],[.695,1.3],[.685,1.444],[.67,1.58],[.653,1.693]],false),4,CIZ);ci(yol([[-.02,2.088],[.12,2.083],[.28,2.075],[.36,2.066],[.44,2.05]],false),4,CIZ);
ci(yol([[.525,.3],[.52,.1],[.505,-.3],[.49,-.8],[.47,-1.2],[.455,-1.35]],false),5,'#2a2c2f',.6,0,.36)}
kaydet('ust',900,4000,'0 0 900 4000');
/* ---- ON: x=(X+.9)*1000 , y=(1-z)*1000 */
MAP=(x,z)=>[(x+.9)*1000,(1-z)*1000];const ay=p=>[...p,...p.filter(q=>q[0]>1e-4).reverse().map(([x,z])=>[-x,z])];
const izg=(d,x0,x1,z0,z1,nz,nx,egri)=>{al(d,'#050506',.7,0,.12);let s='';for(let i=1;i<nz;i++){const z=z0+(z1-z0)*i/nz;s+=yol([[-x1,z-egri],[-x1/2,z-egri*.25],[0,z],[x1/2,z-egri*.25],[x1,z-egri]],false)}let v='';for(let i=0;i<=nx;i++){const x=-x1+2*x1*i/nx;v+=yol([[x,z0-egri],[x,z1]],false)}const id='k'+(+new Date()%1e6)+L.length;DEF+=`<clipPath id="${id}"><path d="${d}"/></clipPath>`;ci(v,3,'#232528',.45,0,.2,`clip-path="url(#${id})"`);ci(s,5.5,'#34373b',.35,0,.32,`clip-path="url(#${id})"`);ci(d,6,'#121315',.4,0,.42)};
izg(yol(ay([[0,.667],[.2,.660],[.35,.645],[.392,.632],[.402,.612],[.398,.535],[.388,.522],[.2,.534],[0,.540]]),true,.7),.5,.4,.535,.67,6,22,.02);
izg(yol(ay([[0,.394],[.2,.384],[.36,.372],[.378,.362],[.368,.325],[.33,.3],[.2,.287],[0,.282]]),true,.8),.3,.38,.28,.395,6,0,.018);
for(const s of[-1,1]){const S=p=>p.map(([x,z])=>[x*s,z]);al(yol(S([[.684,.375],[.668,.392],[.6,.393],[.556,.389],[.549,.34],[.546,.302],[.586,.297],[.64,.313],[.672,.342]]),true,.8),'#0d0e10',.5,0,.36);
const [x,y]=MAP(.632*s,.352);DEF+=`<radialGradient id="s${s+1}"><stop offset="0" stop-color="#d8dde0"/><stop offset=".45" stop-color="#7d8589"/><stop offset="1" stop-color="#2b2f32"/></radialGradient>`;L.push({raw:`<ellipse cx="${x}" cy="${y}" rx="31" ry="32" fill="url(#s${s+1})"/><ellipse cx="${x}" cy="${y}" rx="31" ry="32" fill="none" stroke="#08090a" stroke-width="3"/>`,oz:`<ellipse cx="${x}" cy="${y}" rx="31" ry="32" fill="rgb(12,60,100)"/>`})}
{const [x,y]=MAP(-.467,.471);L.push({raw:`<circle cx="${x}" cy="${y}" r="33" fill="none" stroke="#2e3134" stroke-width="2.5"/>`,oz:`<circle cx="${x}" cy="${y}" r="33" fill="none" stroke="rgb(100,0,95)" stroke-width="3"/>`})}
kaydet('on',1800*2,1000*2,'0 0 1800 1000');
/* ---- ARKA: x=(X+.9)*1000 , y=(1.5-z)*1000 */
MAP=(x,z)=>[(x+.9)*1000,(1.5-z)*1000];
al(yol([[-.488,1.348],[-.3,1.355],[0,1.357],[.3,1.355],[.488,1.348]],false)+yol([[.523,1.215],[.56,1.036],[.55,1.028],[.37,1.026],[0,1.024],[-.37,1.026],[-.55,1.028],[-.56,1.036],[-.523,1.215]],false,.8).replace('M','L')+'Z',SIYAH,.12,0,.45);
al(yol([[-.445,1.325],[-.25,1.333],[0,1.335],[.25,1.333],[.445,1.325],[.48,1.2],[.508,1.075],[.49,1.058],[.3,1.054],[.1,1.054],[-.03,1.057],[-.06,1.075],[-.28,1.077],[-.49,1.058],[-.508,1.075],[-.48,1.2]],true,.5),CAM,.03,0,.44);
/* silecek oyun modelinde ayrı parça */
const TG=[[.556,1.028],[.59,.965],[.599,.865],[.609,.775],[.603,.738],[.585,.717],[.545,.707],[.34,.708],[0,.71]];
ci(yol([...TG,...TG.slice(0,-1).reverse().map(([x,z])=>[-x,z])],false),5,CIZ,.6,0,.25);
for(const s of[-1,1])ci(yol([[.609*s,.77],[.704*s,.764],[.76*s,.752]],false),4,CIZ);
al(yol(ay([[0,.628],[.28,.622],[.33,.612],[.315,.55],[.285,.478],[.26,.47],[0,.468]]),true,.55),'#000',.35,0,.34,'fill-opacity=".13"');
for(const s of[-1,1]){const S=p=>p.map(([x,z])=>[x*s,z]);al(yol(S([[.45,.357],[.505,.386],[.6,.398],[.66,.4],[.673,.38],[.661,.351],[.631,.338],[.5,.34]]),true,.6),'#8e1420',.12,0,.42);al(yol(S([[.5,.375],[.6,.392],[.652,.394],[.66,.379],[.6,.374],[.51,.366]]),true,.6),'#e6c9c8',.1,0,.42)}
al(yol([[-.142,1.375],[-.13,1.387],[0,1.39],[.13,1.387],[.142,1.375],[.13,1.366],[0,1.367],[-.13,1.366]],true,.6),'#7d1019',.12,0,.55);
for(const [x,z] of[[-.62,.56],[-.36,.56],[.36,.56],[.62,.56]]){const[a,b]=MAP(x,z);L.push({raw:`<circle cx="${a}" cy="${b}" r="10" fill="#2c2e30"/>`,oz:`<circle cx="${a}" cy="${b}" r="10" fill="rgb(100,0,135)"/>`})}
al(duz([[-.74,.272],[.74,.272],[.74,.1],[-.74,.1]]),'#0c0d0e',.9);
kaydet('arka',1800*2,1500*2,'0 0 1800 1500');
/* ---- FAR: 1. fotografin pikselleri (815..1105, 725..885) */
MAP=(x,y)=>[x,y];
DEF=`<linearGradient id="kr" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#7d8486"/><stop offset=".3" stop-color="#d5d9da"/><stop offset=".62" stop-color="#9aa1a3"/><stop offset="1" stop-color="#5d6466"/></linearGradient><linearGradient id="an" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f4648"/><stop offset=".38" stop-color="#b9c0c1"/><stop offset=".55" stop-color="#4d5557"/><stop offset=".85" stop-color="#4d5557"/><stop offset="1" stop-color="#eef0ef"/></linearGradient><clipPath id="fc"><path d="${yol([[827,788],[831,765],[847,749],[869,742],[915,739],[940,742],[984,762],[1029,792],[1068,822],[1088,846],[1094,858],[1090,868],[1079,871],[1040,868],[981,854],[901,833],[852,813],[834,802]])}"/></clipPath><clipPath id="ac"><ellipse cx="965" cy="812" rx="36" ry="39" transform="rotate(-6 965 812)"/></clipPath><clipPath id="sc"><path d="M847 803C846 786 860 776 880 776Q902 777 922 787Q914 806 916 840Q880 836 864 825Q849 815 847 803Z"/></clipPath>`;
const FD=yol([[825,790],[828,765],[845,748],[868,740],[915,737],[940,740],[985,760],[1030,790],[1070,820],[1090,845],[1097,858],[1092,870],[1080,874],[1040,870],[980,857],[900,836],[850,815],[832,803]]);
al(FD,'#0a0b0c',.3,0,.44);const kz=n=>`rgb(${n})`;
L.push({raw:`<g clip-path="url(#fc)"><rect x="815" y="725" width="290" height="160" fill="url(#kr)"/>
<path d="M850 752Q905 738 950 750T1040 806L1034 812Q990 772 945 760T852 762Z" fill="#f6f7f6" opacity=".75"/>${[0,1,2,3,4,5,6].map(i=>`<path d="M${880+i*14} ${742+i*1.5}q18 2 30 12" stroke="#9ba1a2" stroke-width="1.1" fill="none"/>`).join('')}
<path d="M916 790Q930 783 945 779L944 846L913 840Q908 812 916 790Z" fill="#3d4345"/>
<g clip-path="url(#sc)"><rect x="840" y="770" width="90" height="75" fill="#9da3a3"/><path d="M847 790Q880 772 925 787L918 800L850 800Z" fill="#5f6668"/>${[0,1,2,3].map(i=>`<path d="M846 ${797+i*8}Q880 ${793+i*8} 906 ${800+i*8}" stroke="#f3f4f2" stroke-width="2.2" fill="none"/><path d="M850 ${801+i*8}Q880 ${797+i*8} 904 ${804+i*8}" stroke="#5d6365" stroke-width="1.8" fill="none"/>`).join('')}<path d="M872 826L890 842L916 842L905 818Z" fill="#a5aaab"/><ellipse cx="864" cy="803" rx="7" ry="6" fill="#d99a4a" opacity=".55"/></g><path d="M847 803C846 786 860 776 880 776Q902 777 922 787" stroke="#f7f8f7" stroke-width="1.4" fill="none"/>
<g clip-path="url(#ac)"><rect x="920" y="765" width="90" height="95" fill="url(#an)"/><path d="M928 800H1004M932 806H1004" stroke="#5a6264" stroke-width="1.4"/>${Array.from({length:12},(_,i)=>`<path d="M${962+i*3.6} ${779+i*.8}l-5 22" stroke="#eef0ef" stroke-width=".8" opacity=".7"/>`).join('')}<path d="M935 825Q965 818 1002 826L996 846Q968 832 940 842Z" fill="#363d40"/><path d="M945 848Q968 838 996 848L985 858H955Z" fill="#fafbfa"/><circle cx="941" cy="812" r="9" fill="#2a2f31"/><circle cx="941" cy="811" r="5.5" fill="#aeb5b7"/><circle cx="941" cy="811" r="2.6" fill="#1b1e20"/><circle cx="957" cy="826" r="5" fill="#30363a"/><path d="M943 816L956 812L952 826Z" fill="#f1f2f1"/></g>
<ellipse cx="965" cy="812" rx="36.5" ry="39.5" transform="rotate(-6 965 812)" fill="none" stroke="#f5f6f5" stroke-width="2.2"/><path d="M1001 798Q1006 822 993 848" stroke="#4b5254" stroke-width="3" fill="none"/>
<path d="M1006 806Q1060 828 1086 858L1070 868Q1030 852 996 850Q1008 828 1006 806Z" fill="#9aa1a3" opacity=".75"/><path d="M1012 822Q1036 829 1052 840Q1044 843 1034 839Q1018 834 1012 832Z" fill="#f4f5f4" stroke="#6b7274" stroke-width="1.3"/>
<path d="${FD}" fill="none" stroke="#dfe2e2" stroke-width="3" opacity=".8"/></g>`,oz:`<g clip-path="url(#fc)"><rect x="815" y="725" width="290" height="160" fill="rgb(10,20,128)"/></g>`});
ci(FD,2,'#08090a',.4,0,.42);
kaydet('far',290*8,160*8,'815 725 290 160');
/* ---- STOP: 2. fotografin pikselleri (545..715, 280..490) */
DEF=`<linearGradient id="kz" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#4a0710"/><stop offset=".55" stop-color="#8a0c17"/><stop offset="1" stop-color="#a8131e"/></linearGradient><linearGradient id="kl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a89c"/><stop offset="1" stop-color="#94655a"/></linearGradient>`;
al(yol([[652,287],[668,291],[690,298],[702,308],[703,325],[699,360],[691,408],[684,440],[674,455],[640,464],[600,473],[560,481],[556,478],[564,460],[590,407],[618,350],[640,308]],true,.6),'#08090b',.12,0,.53);
al(yol([[646,296],[665,298],[684,306],[688,318],[686,350],[679,400],[672,428],[655,444],[610,456],[566,467],[563,462],[588,412],[615,356],[634,318]],true,.55),'url(#kz)',.06,0,.55);
L[L.length-1].r=.06;ci(yol([[655,308],[676,314],[679,325],[675,360],[668,402],[660,424],[640,436],[600,447],[574,455]],false),9,'#c41e1c',.06,0,.55);ci(yol([[655,308],[676,314],[679,325],[675,360],[668,402],[660,424],[640,436],[600,447],[574,455]],false),2.5,'#f0503c',.06,0,.55);
al(yol([[648,320],[662,322],[664,335],[659,362],[652,368],[626,367],[624,360],[634,338]],true,.6),'#5b0a13',.06,0,.55);al(yol([[649,323],[660,325],[661,336],[656,360],[650,365],[630,364],[628,359],[637,339]],true,.6),'url(#kl)',.06,0,.54);
al(yol([[618,380],[650,377],[655,384],[648,412],[640,425],[600,437],[594,430],[606,396]],true,.6),'#5b0a13',.06,0,.55);al(yol([[620,383],[648,380],[652,386],[645,410],[638,422],[602,433],[598,428],[609,398]],true,.6),'#8c2028',.06,0,.54);
kaydet('stop',170*8,210*8,'545 280 170 210');
/* ---- IŞIK VERİSİ: R bölge, G park/gündüz, B kısa far ya da fren (tools/arac/lamba.mjs) */
const SV=(ad,W,H,vb,ic)=>{const s=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vb}" style="display:block"><style>g *{mix-blend-mode:screen}</style><rect x="0" y="0" width="2000" height="2000"/><g>${ic}</g></svg>`;OUT.push([ad,W,H,s,s])};
SV('farv',290*8,160*8,'815 725 290 160',`<path d="${FD}" fill="#f00" stroke="#f00" stroke-width="1.5"/><path d="M1012 822Q1036 829 1052 840Q1044 843 1034 839Q1018 834 1012 832Z" fill="#0f0"/><ellipse cx="965" cy="812" rx="36" ry="39" transform="rotate(-6 965 812)" fill="#026"/><ellipse cx="965" cy="812" rx="36" ry="39" transform="rotate(-6 965 812)" fill="none" stroke="#070" stroke-width="2"/><ellipse cx="965" cy="812" rx="27" ry="30" fill="#00a"/><ellipse cx="962" cy="812" rx="15" ry="17" fill="#00f"/>`);
{const BR='M655 308Q676 312 679 325Q678 345 675 360L668 402Q666 420 655 428Q645 436 600 447L574 455';SV('stopv',170*8,210*8,'545 280 170 210',`<path d="${yol([[652,287],[668,291],[690,298],[702,308],[703,325],[699,360],[691,408],[684,440],[674,455],[640,464],[600,473],[560,481],[556,478],[564,460],[590,407],[618,350],[640,308]],true,.6)}" fill="#f00" stroke="#f00" stroke-width="1.5"/><path d="${BR}" fill="none" stroke="#0f0" stroke-width="8" stroke-linecap="round"/><path d="${BR}" fill="none" stroke="#009" stroke-width="8" stroke-linecap="round"/><path d="M649 323L660 325L661 336L656 360L650 365L630 364L628 359L637 339Z" fill="#003"/><path d="M620 383L648 380L652 386L645 410L638 422L602 433L598 428L609 398Z" fill="#00f"/>`)}
(async()=>{const b=await chromium.launch({channel:'chrome'});await Promise.all(OUT.map(async([ad,W,H,r,o])=>{const p=await b.newPage({viewport:{width:W,height:H}});for(const[k,s]of[['r',r],['o',o]]){await p.setContent('<body style="margin:0;background:transparent">'+s);await p.screenshot({path:`p_${ad}_${k}.png`,omitBackground:true})}}));
const p=await b.newPage({viewport:{width:1600,height:1450}});const fs=require('fs');await p.setContent('<body style="margin:0;background:#9fb3c8">'+['yan','ust','on','arka','far','stop'].map(a=>`<img src="data:image/png;base64,${fs.readFileSync(`p_${a}_r.png`).toString('base64')}" style="height:${a=='yan'?720:a=='ust'?700:440}px;margin:3px">`).join(''));await p.waitForTimeout(500);await p.screenshot({path:'pano.jpg',type:'jpeg',quality:85});await b.close()})()

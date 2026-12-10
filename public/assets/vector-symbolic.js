(function (root, factory) {
    const api = factory(typeof module === 'object' && module.exports ? require('./workshop-math') : root.WorkshopMath);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.VectorSymbolic = api;
})(globalThis, function (R) {
    // Exact sparse polynomials, with a bounded degree and rational coefficients.
    const plusRat = (a,b) => R.rational(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
    const constant = n => new Map(n[0] ? [['', n]] : []);
    const one = () => constant(R.one());
    function put(out, k, v) {
        if (k.length > 8) throw Error('Maximum total polynomial degree is 8.');
        const sum = plusRat(out.get(k) || R.zero(), v);
        if (sum[0]) out.set(k, sum); else out.delete(k);
        if (out.size > 120) throw Error('This expression is too large for the notebook.');
    }
    function addP(a,b) { const out = new Map(a); for (const [k,v] of b) put(out,k,v); return out; }
    function negP(a) { return new Map([...a].map(([k,v]) => [k,R.neg(v)])); }
    // Square-root prime factors use private internal characters. Pairing the
    // same prime factor during multiplication produces an exact rational factor.
    const RADICAL_BASE=0xe000, RADICAL_MAX=1000;
    const radicalPrime=c=>c.charCodeAt(0)-RADICAL_BASE;
    const isRadical=c=>radicalPrime(c)>=2&&radicalPrime(c)<=RADICAL_MAX;
    function mulP(a,b) {
        const out = new Map();
        for (const [k,v] of a) for (const [l,w] of b) {
            let coefficient=R.mul(v,w), key='';
            const chars=[...k+l].sort();
            for(let i=0;i<chars.length;i++) {
                if(isRadical(chars[i])&&chars[i]===chars[i+1]) {
                    coefficient=R.mul(coefficient,R.rational(BigInt(radicalPrime(chars[i])),1n));i++;
                } else key+=chars[i];
            }
            put(out,key,coefficient);
        }
        return out;
    }
    const sameP = (a,b) => a.size === b.size && [...a].every(([k,v]) => b.has(k) && R.equal(v,b.get(k)));
    function scalar(n,d=one()) {
        if (!d.size) throw Error('Division by zero.');
        // Keep symbolic denominators instead of silently cancelling possible zero factors.
        if (d.size===1) {
            const [key,q]=d.entries().next().value;
            if([...key].every(c=>c==='π'||isRadical(c))) {
                const roots=[...key].filter(isRadical).join('');
                if(roots){const factor=new Map([[roots,R.one()]]);n=mulP(n,factor);d=mulP(d,factor);}
                let [dk,dv]=d.entries().next().value;
                n=new Map([...n].map(([k,v])=>[k,R.div(v,dv)]));
                while(dk.includes('π')&&[...n.keys()].every(k=>k.includes('π'))){dk=dk.replace('π','');n=new Map([...n].map(([k,v])=>[k.replace('π',''),v]));}
                return {n,d:new Map([[dk,R.one()]])};
            }
        }
        return {n,d};
    }
    const number = q => scalar(constant(q));
    const symbol = k => scalar(new Map([[k,R.one()]]));
    const isVec = Array.isArray;
    function requireScalar(a) { if (isVec(a)) throw Error('A scalar is required here, not a vector.'); return a; }
    function pair(a,b) { if (!isVec(a)||!isVec(b)||a.length!==b.length) throw Error('Use two vectors of the same dimension.'); }
    function add(a,b) { if(isVec(a)||isVec(b)){pair(a,b);return a.map((v,i)=>add(v,b[i]));} return sameP(a.d,b.d)?scalar(addP(a.n,b.n),a.d):scalar(addP(mulP(a.n,b.d),mulP(b.n,a.d)),mulP(a.d,b.d)); }
    function neg(a) { return isVec(a)?a.map(neg):scalar(negP(a.n),a.d); }
    const sub=(a,b)=>add(a,neg(b));
    function mul(a,b) { if(isVec(a)&&isVec(b)) throw Error('Choose the dot or cross product for two vectors.'); if(isVec(a))return a.map(v=>mul(v,b));if(isVec(b))return b.map(v=>mul(a,v));return scalar(mulP(a.n,b.n),mulP(a.d,b.d)); }
    function div(a,b) { requireScalar(b);if(!b.n.size)throw Error('Division by zero.');if(isVec(a))return a.map(v=>div(v,b));return scalar(mulP(a.n,b.d),mulP(a.d,b.n)); }
    function dot(a,b) { pair(a,b);return a.reduce((sum,v,i)=>add(sum,mul(v,b[i])),number(R.zero())); }
    function cross(a,b) { pair(a,b);if(a.length!==3)throw Error('The cross product requires two 3D vectors.');return [sub(mul(a[1],b[2]),mul(a[2],b[1])),sub(mul(a[2],b[0]),mul(a[0],b[2])),sub(mul(a[0],b[1]),mul(a[1],b[0]))]; }
    function rationalValue(a) { requireScalar(a);if([...a.n.keys(),...a.d.keys()].some(Boolean))return null;return R.div(a.n.get('')||R.zero(),a.d.get('')); }
    function power(a,b) { requireScalar(a);const q=rationalValue(b);if(!q||q[1]!==1n||q[0]<-6n||q[0]>6n)throw Error('Use integer exponents from −6 to 6.');let result=number(R.one()); for(let i=0;i<Math.abs(Number(q[0]));i++)result=mul(result,a);return q[0]<0n?div(number(R.one()),result):result; }
    function formatP(p) {
        if(!p.size)return '0';
        return [...p].sort(([a],[b])=>b.length-a.length||a.localeCompare(b)).map(([k,v],i)=>{
            const negative=v[0]<0n, abs=negative?R.neg(v):v;
            const radicals=[...k].filter(isRadical), ordinary=[...k].filter(c=>!isRadical(c)).join('');
            const vars=[...(ordinary.match(/(.)\1*/g)||[]).map(s=>s.length===1?s:s[0]+'^'+s.length),...(radicals.length?[radicals.reduce((n,c)=>n*radicalPrime(c),1)<=1000000?'sqrt('+radicals.reduce((n,c)=>n*radicalPrime(c),1)+')':radicals.map(c=>'sqrt('+radicalPrime(c)+')').join('*')]:[])].join('*');
            const coefficient=k&&R.equal(abs,R.one())?'':R.ratText(abs)+(k?'*':'');
            return (negative?'-':i?'+':'')+coefficient+vars;
        }).join('');
    }
    function format(a) { if(isVec(a))return '⟨'+a.map(format).join(', ')+'⟩';if(sameP(a.d,one()))return formatP(a.n);return '('+formatP(a.n)+')/('+formatP(a.d)+')'; }
    function equal(a,b) { if(isVec(a)||isVec(b))return isVec(a)&&isVec(b)&&a.length===b.length&&a.every((v,i)=>equal(v,b[i]));return sameP(mulP(a.n,b.d),mulP(b.n,a.d)); }
    function sqrtInteger(n) {
        if(n===0n)return number(R.zero());
        // Bound trial factorisation; exact rational perfect squares remain supported.
        const approx=BigInt(Math.round(Math.sqrt(Number(n))));
        if(approx*approx===n)return number(R.rational(approx,1n));
        if(n>1000000n)throw Error('This radical is too large for exact factorisation. Keep it in square-root form.');
        let outside=1n, key='';
        for(let p=2n;p*p<=n;p++) {
            let count=0;while(n%p===0n){n/=p;count++;}
            outside*=p**BigInt(Math.floor(count/2));
            if(count%2){if(p>BigInt(RADICAL_MAX))throw Error('Radical factor is outside the supported range.');key+=String.fromCharCode(RADICAL_BASE+Number(p));}
        }
        if(n>1n){if(n>BigInt(RADICAL_MAX))throw Error('Radical factor is outside the supported range.');key+=String.fromCharCode(RADICAL_BASE+Number(n));}
        return scalar(new Map([[key,R.rational(outside,1n)]]));
    }
    function squareRoot(a) {
        const q=rationalValue(a);
        if(!q||q[0]<0n)throw Error('Exact simplification currently supports square roots of non-negative rational numbers.');
        return div(sqrtInteger(q[0]),sqrtInteger(q[1]));
    }
    const functions = {
        sqrt:{n:1,f:squareRoot},
        dot: {n:2,f:dot}, cross:{n:2,f:cross}, norm2:{n:1,f:a=>dot(a,a)}, triple:{n:3,f:(a,b,c)=>dot(cross(a,b),c)},
        proj:{n:2,f:(a,b)=>mul(div(dot(a,b),dot(b,b)),b)},
        perp:{n:2,f:(a,b)=>sub(a,mul(div(dot(a,b),dot(b,b)),b))},
        det:{n:2,f:(a,b)=>{pair(a,b);if(a.length!==2)throw Error('The 2D determinant needs two 2D vectors.');return sub(mul(a[0],b[1]),mul(a[1],b[0]));}}
    };
    function parse(text, definitions=new Map()) {
        const raw=String(text).replace(/√\s*\(/g,'sqrt(').replace(/−/g,'-').replace(/÷/g,'/').replace(/²/g,'^2').replace(/³/g,'^3').replace(/\[/g,'⟨').replace(/\]/g,'⟩');
        if(raw.length>500)throw Error('Use a shorter expression.');
        const tokens=raw.match(/\d+(?:\.\d+)?|\.\d+|π|[a-zA-Zα-ορ-ωΑ-Ω][a-zA-Zα-ορ-ωΑ-Ω0-9]*|[^\s]/g)||[];let i=0,depth=0;
        const peek=()=>tokens[i], take=()=>tokens[i++];
        function expect(token){if(take()!==token)throw Error('Expected '+token+'.');}
        function sequence(end){const args=[sum()];while(peek()===','){take();args.push(sum());}expect(end);return args;}
        function primary(){if(++depth>40)throw Error('Expression nesting is too deep.');let a;const t=take();
            if(t==='('){const args=sequence(')');a=args.length===1?args[0]:args;}
            else if(t==='⟨'){a=sequence('⟩');}
            else if(t&&/^\d|^\.\d/.test(t)){const p=t.split('.');a=number(R.rational(BigInt(p.join('')),10n**BigInt((p[1]||'').length)));}
            else if(t==='π'||t==='pi')a=symbol('π');
            else if(t&&/^[a-zA-Zα-ωΑ-Ω]/.test(t)){
                if(Object.hasOwn(functions,t)&&peek()==='('){take();const args=sequence(')');const fn=functions[t];if(args.length!==fn.n)throw Error(`${t} needs ${fn.n} arguments.`);a=fn.f(...args);}
                else if(definitions.has(t))a=definitions.get(t);
                else if(/^[a-zA-Zα-ωΑ-Ω]$/.test(t))a=symbol(t);
                else if(/^[a-zA-Z]{2,3}$/.test(t)&&!Object.hasOwn(functions,t))a=[...t].map(k=>definitions.get(k)||symbol(k)).reduce(mul);
                else throw Error('Unknown name '+t+'. Define a vector first or use a single-letter variable.');
            } else throw Error('Enter a number, variable or vector.');
            if(isVec(a)&&(a.length<2||a.length>3||a.some(isVec)))throw Error('A vector needs two or three scalar components.');depth--;return a;
        }
        function exponent(){let a=primary();if(peek()==='^'){take();a=power(a,unary());}return a;}
        function unary(){if(peek()==='-'||peek()==='+'){const t=take();return t==='-'?neg(unary()):unary();}return exponent();}
        function product(){let a=unary();while(i<tokens.length){const t=peek();if(['*','/','·','×'].includes(t)){take();const b=unary();a=t==='/'?div(a,b):t==='·'&&isVec(a)&&isVec(b)?dot(a,b):t==='×'&&isVec(a)&&isVec(b)?cross(a,b):mul(a,b);}else if(t==='('||t==='⟨'||t==='π'||/^[a-zA-Zα-ωΑ-Ω]|^\d|^\.\d/.test(t)){a=mul(a,unary());}else break;}return a;}
        function sum(){let a=product();while(peek()==='+'||peek()==='-'){const t=take(),b=product();a=t==='+'?add(a,b):sub(a,b);}return a;}
        const result=sum();if(i!==tokens.length)throw Error('Unexpected symbol '+peek()+'.');return result;
    }
    function context(rows){const defs=new Map();for(const row of rows){const m=String(row).match(/^\s*([a-zA-Zα-ωΑ-Ω][a-zA-Zα-ωΑ-Ω0-9]*)\s*=\s*(.+)$/);if(!m)continue;try{const value=parse(m[2],defs);defs.set(m[1],value);}catch{ /* An unfinished line does not define a value. */ }}return defs;}
    function evaluate(text,defs=new Map()){const m=String(text).match(/^\s*([a-zA-Zα-ωΑ-Ω][a-zA-Zα-ωΑ-Ω0-9]*)\s*=\s*(.+)$/);return parse(m?m[2]:text,defs);}
    function check(text,defs=new Map()){const parts=String(text).split('=');if(parts.length<2||parts.some(p=>!p.trim()))throw Error('Write an equality with two or more expressions.');const first=parse(parts[0],defs);return parts.slice(1).every(p=>equal(first,parse(p,defs)));}
    function equivalent(a,b,polynomialOnly=false){try{const x=parse(a),y=parse(b);const valid=z=>isVec(z)?z.every(valid):sameP(z.d,one());return (!polynomialOnly||valid(x)&&valid(y))&&equal(x,y);}catch{return false;}}
    function constantEquivalent(a,b){try{const x=parse(a),y=parse(b);const valid=z=>!isVec(z)&&[...z.n.keys(),...z.d.keys()].every(k=>[...k].every(c=>c==='π'||isRadical(c)));return valid(x)&&valid(y)&&equal(x,y);}catch{return false;}}
    function length(a){const square=dot(a,a),q=rationalValue(square);if(q&&q[0]>=0n){const n=BigInt(Math.round(Math.sqrt(Number(q[0])))),d=BigInt(Math.round(Math.sqrt(Number(q[1]))));if(n*n===q[0]&&d*d===q[1])return R.ratText(R.rational(n,d));}return 'sqrt('+format(square)+')';}
    function linearEquation(text,variables,definitions) {
        const parts=String(text).split('=');if(parts.length!==2)throw Error('Write a linear equation with two sides.');
        const ctx=new Map(definitions);variables.forEach(name=>ctx.delete(name));
        const p=requireScalar(sub(parse(parts[0],ctx),parse(parts[1],ctx)));
        if(!sameP(p.d,one())||[...p.n.keys()].some(k=>k!==''&&!variables.includes(k)))throw Error('The equation must be linear in the chosen variables, with exact rational coefficients.');
        return {coeff: variables.map(k=>p.n.get(k)||R.zero()),constant:R.neg(p.n.get('')||R.zero())};
    }
    function solve(equations,variables,definitions=new Map()) {
        if(!Array.isArray(variables)||variables.length<1||variables.length>2||new Set(variables).size!==variables.length||variables.some(v=>!(/^[a-zA-Z]$/).test(v))||equations.length!==variables.length)throw Error('Choose one or two different single-letter variables, with one equation per variable.');
        const rows=equations.map(text=>linearEquation(text,variables,definitions));
        if(variables.length===1){const a=rows[0].coeff[0],b=rows[0].constant;if(!a[0])throw Error(b[0]?'The equation is inconsistent.':'Every value satisfies the equation.');return [variables[0]+'='+R.ratText(R.div(b,a))];}
        const [a,b]=rows[0].coeff,[c,d]=rows[1].coeff,e=rows[0].constant,f=rows[1].constant;
        const diff=(x,y)=>plusRat(x,R.neg(y)),det=diff(R.mul(a,d),R.mul(b,c));
        if(!det[0])throw Error('The coefficient determinant is zero. There is no unique solution; inspect consistency or dependence.');
        const x=R.div(diff(R.mul(e,d),R.mul(b,f)),det),y=R.div(diff(R.mul(a,f),R.mul(e,c)),det);
        return [variables[0]+'='+R.ratText(x),variables[1]+'='+R.ratText(y)];
    }
    function solveQuadratic(text,variable,definitions=new Map()) {
        if(!/^[a-zA-Z]$/.test(variable))throw Error('Choose one single-letter unknown.');
        const parts=String(text).split('=');if(parts.length!==2)throw Error('Write one equation with two sides.');
        const ctx=new Map(definitions);ctx.delete(variable);
        const p=requireScalar(sub(parse(parts[0],ctx),parse(parts[1],ctx)));
        if(!sameP(p.d,one())||[...p.n.keys()].some(k=>!['',variable,variable+variable].includes(k)))throw Error('Use a quadratic equation with rational coefficients.');
        const a=number(p.n.get(variable+variable)||R.zero()),b=number(p.n.get(variable)||R.zero()),c=number(p.n.get('')||R.zero());
        if(!a.n.size)return solve([text],[variable],definitions);
        const two=number(R.rational(2n,1n)),four=number(R.rational(4n,1n));
        const D=sub(mul(b,b),mul(four,mul(a,c))),d=rationalValue(D);
        if(d[0]<0n)throw Error('No real roots: the discriminant is negative.');
        const root=squareRoot(D),den=mul(two,a),x=div(add(neg(b),root),den),y=div(sub(neg(b),root),den);
        return [variable+'='+format(x),...(!equal(x,y)?[variable+'='+format(y)]:[])];
    }
    function numericVector(a){if(!isVec(a))throw Error('Select a vector to draw.');return a.map(x=>{const q=rationalValue(x);if(!q)throw Error('Assign numerical values to all components before drawing.');return R.num(q);});}
    return {parse,format,equal,context,evaluate,check,equivalent,length,numericVector,isVec,solve,solveQuadratic,constantEquivalent};
});

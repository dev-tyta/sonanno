import fs from 'node:fs';import {LOOKS} from './looks.mjs';
export const order=['cover','months','done','august','who','books'];
for(const l of LOOKS)fs.writeFileSync(`project/Look${l.id}.dc.html`,`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${l.id} look</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="${l.fonts}">
<style>
body{margin:0}
a{color:inherit}a:hover{color:inherit}
</style>
</helmet>
<div style="width: 2500px; height: 844px; display: flex; gap: 32px">${l.defs||''}${order.map(k=>l.cards[k]).join('\n')}</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":2500,"height":844}}'>
class Component extends DCLogic { renderVals() { return {}; } }
</script>
</body>
</html>
`);

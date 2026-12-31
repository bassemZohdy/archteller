// A page with nothing to play (TASK-248): one step in which nothing moves, such as a CALM file without a flow or a decision. It shows the
// finished picture and its texts, and has no step buttons, no player and no route. The build adds this file to such a page only.
html('style', {}, document.head, '#dots,#back,#pp,#next,#loop,#rate,#scrub>:not(#more),#cps,#capmeta{display:none!important}#ctl{margin-inline-start:auto}#panel .inh{margin-bottom:6px}');
S.playing = S.loop = false;
addEventListener('keydown', (e) => { if (e.key === ' ' && !e.target.closest('button,[role=button]')) e.stopImmediatePropagation(); }, true); // Space plays nothing
HOOK.chrome = () => $('#svg').setAttribute('aria-label', DATA.title);

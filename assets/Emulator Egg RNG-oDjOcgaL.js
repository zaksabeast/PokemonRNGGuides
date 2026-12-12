import{t as e}from"./jsx-runtime-Bl9_0yti.js";import{s as t}from"./index-BqECjABJ.js";var n=e(),r={title:`RNG UOVA SMERALDO`,navDrawerTitle:`RNG UOVA SMERALDO`,description:`Learn how to RNG eggs in Pokémon Emerald using the Daycare. Get perfect IVs, natures, and shinies.`,slug:`it-emulator-emerald-egg`,translation:{enSlug:`emulator-emerald-egg`,language:`it`}};function i(e){let r={a:`a`,h2:`h2`,li:`li`,ol:`ol`,p:`p`,strong:`strong`,ul:`ul`,...t(),...e.components},{EmeraldHeldEgg:i,EmeraldPickupEgg:a,YouTubeTable:s}=r;return i||o(`EmeraldHeldEgg`,!0),a||o(`EmeraldPickupEgg`,!0),s||o(`YouTubeTable`,!0),(0,n.jsxs)(n.Fragment,{children:[(0,n.jsx)(s,{videos:[{title:`Ottieni uova cromatiche perfette`,description:`Video in inglese`,id:`JtwSZgw6Q4U`}]}),`
`,(0,n.jsx)(r.h2,{children:`Introduzione`}),`
`,(0,n.jsx)(r.p,{children:`Le uova in Smeraldo vengono generate in due fasi: il PID viene impostato quando si esegue una fase che crea l'uovo,
e gli IV vengono impostati quando lo si ritira dall'addetto all'asilo. Dovrai eseguire due RNG per ottenere un uovo cromatico perfetto.`}),`
`,(0,n.jsx)(r.h2,{children:`Strumenti`}),`
`,(0,n.jsxs)(r.ul,{children:[`
`,(0,n.jsx)(r.li,{children:(0,n.jsx)(r.a,{href:`/mgba-setup`,children:`mGBA con lua scripts`})}),`
`]}),`
`,(0,n.jsx)(r.h2,{children:`Ottenere il Pokémon Cromatico`}),`
`,(0,n.jsxs)(r.ol,{children:[`
`,(0,n.jsx)(r.li,{children:`Apri la scheda "Pokemon Info" negli script Lua per visualizzare gli IV e la natura dei Pokémon genitori. Annotateli per dopo.`}),`
`,(0,n.jsx)(r.li,{children:`Metti entrambi i Pokémon nella Pensione. Il primo genitore assegnato alla Pensione è il Genitore 1, il secondo è il Genitore 2. Annotalo per dopo.`}),`
`,(0,n.jsx)(r.li,{children:`Parla con l'anziano della pensione per verificare la compatibilità dei genitori. Inseriscila nello strumento RNG sottostante.`}),`
`,(0,n.jsx)(r.li,{children:`Cammina dentro la pensione finché il contatore dei passi dello script lua non segna 1.`}),`
`,(0,n.jsx)(r.li,{children:`Salva il gioco, riavvialo, e mettilo in pausa dopo aver caricato il salvataggio.`}),`
`,(0,n.jsx)(r.li,{children:`Cambia nella scheda "Breeding" negli script Lua e inserisci la "Calibration", "Initial Seed", "TID", "SID", e "Advances" (come "Advance Iniziali")
nello strumento RNG sottostante. Inserisci anche la natura del genitore non Ditto o femmina. Opzionalmente, filtra per cromaticità, natura e genere.`}),`
`,(0,n.jsx)(r.li,{children:`Clicca "Genera" per ottenere una lista di potenziali PID, e scegline uno come target. Se non ci sono risultati, incrementa "Advance Massime".`}),`
`,(0,n.jsx)(r.li,{children:`Riprendi il gioco.`}),`
`,(0,n.jsx)(r.li,{children:`Se ci sono aggiornamenti, apri il menu del gioco (premi Start), poi apri e chiudi il Pokedex per ogni aggiornamento.`}),`
`,(0,n.jsx)(r.li,{children:`Ferma il gioco vicino al tuo Advance Target, poi crea un savestate.`}),`
`,(0,n.jsx)(r.li,{children:`Avanza manualmente il gioco (Ctrl+N su Windows, Cmd+N su Mac) finché non raggiungi il tuo Advance Target.`}),`
`,(0,n.jsx)(r.li,{children:`Tieni premuto il tasto di movimento per far camminare il tuo personaggio, poi riprendi il gioco continuando a tenere premuto il tasto. Cammina nella stessa direzione in cui il personaggio è rivolto (ad esempio, se è rivolto verso sinistra, tieni premuto il tasto sinistro).`}),`
`,(0,n.jsx)(r.li,{children:`L'uovo che ricevi dovrebbe avere il tuo PID target.`}),`
`,(0,n.jsx)(r.li,{children:`Se hai mancato il target, inserisci la natura nello strumento RNG per scoprire in che Advance sei arrivato.`}),`
`,(0,n.jsx)(r.li,{children:`Sottrai l'Advance colpito dal tuo target, e inserisci il risultato nel campo "Ritardo" dello strumento RNG, poi rigenera i risultati e ritenta.`}),`
`]}),`
`,(0,n.jsx)(r.p,{children:(0,n.jsx)(r.strong,{children:`Congratulazioni! Ora hai un uovo cromatico!`})}),`
`,(0,n.jsx)(i,{lua:!0}),`
`,(0,n.jsx)(r.h2,{children:`Ottenere le IV`}),`
`,(0,n.jsxs)(r.ol,{children:[`
`,(0,n.jsx)(r.li,{children:`Cammina fuori e salva accanto all'anziano della pensione. Poi riavvia il gioco.`}),`
`,(0,n.jsx)(r.li,{children:`Dopo aver caricato il salvataggio, controlla la tua Carta Allenatore, girala una volta e chiudi il menu.`}),`
`,(0,n.jsx)(r.li,{children:`Parla con l'anziano finché non vedi la scritta "Abbine cura". Ferma il gioco e fai un savestate.`}),`
`,(0,n.jsx)(r.li,{children:`Inserisci le Advance attuali nel campo "Advance Iniziali" dello strumento RNG sottostante.`}),`
`,(0,n.jsx)(r.li,{children:`Inserisci le IV dei Pokémon genitori nello strumento RNG sottostante.`}),`
`,(0,n.jsx)(r.li,{children:`Clicca "Genera" per ottenere una lista di risultati possibili, e scegli un Advance Target.`}),`
`,(0,n.jsx)(r.li,{children:`Ferma il gioco vicino al tuo Advance Target, poi crea un savestate.`}),`
`,(0,n.jsx)(r.li,{children:`Avanza manualmente il gioco (Ctrl+N su Windows, Cmd+N su Mac) finché non raggiungi il tuo Advance Target.`}),`
`,(0,n.jsx)(r.li,{children:`Tieni premuto il tasto "A" e riprendi il gioco per ricevere l'uovo nell'Advance Target.`}),`
`,(0,n.jsx)(r.li,{children:`Usa la scheda "Pokemon Info" negli script lua e controlla le IV del Pokémon ricevuto.`}),`
`,(0,n.jsx)(r.li,{children:`Se hai mancato il target, inserisci le IV nello strumento RNG per trovare l'Advance colpito. Potrebbe essere necessario modificare il campo "Metodo" per trovare una corrispondenza.`}),`
`,(0,n.jsx)(r.li,{children:`Sottrai l'Advance colpito dal tuo target, e inserisci il risultato nel campo "Ritardo" dello strumento RNG, poi rigenera i risultati e ritenta.`}),`
`]}),`
`,(0,n.jsx)(r.p,{children:(0,n.jsx)(r.strong,{children:`Congratulazioni! Ora il tuo uovo ha delle IV fantastiche!`})}),`
`,(0,n.jsx)(a,{}),`
`,(0,n.jsx)(r.h2,{children:`Credits`}),`
`,(0,n.jsxs)(r.ul,{children:[`
`,(0,n.jsxs)(r.li,{children:[`Thanks to all `,(0,n.jsx)(r.a,{href:`https://github.com/Admiral-Fish/PokeFinder`,children:`PokeFinder`}),` contributors, whose work this tool is built upon.`]}),`
`,(0,n.jsx)(r.li,{children:`Chinese translation: xuanyelin, Hakuhiro.`}),`
`,(0,n.jsx)(r.li,{children:`Italian translation: Fiask.`}),`
`]})]})}function a(e={}){let{wrapper:r}={...t(),...e.components};return r?(0,n.jsx)(r,{...e,children:(0,n.jsx)(i,{...e})}):i(e)}function o(e,t){throw Error(`Expected `+(t?`component`:`object`)+" `"+e+"` to be defined: you likely forgot to import, pass, or provide it.")}export{a as default,r as frontmatter};
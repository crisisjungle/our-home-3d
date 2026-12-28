const marks={
 bell:'M5 10a7 7 0 0 1 14 0c0 4.1 1.5 5.4 2 7H3c.5-1.6 2-2.9 2-7ZM10 20a2.2 2.2 0 0 0 4 0M12 1v2M3 4 1.7 6.3M21 4l1.3 2.3',
 cathedral:'M2 21h20M4 21V8l2-5 2 5v5l4-8 4 8V8l2-5 2 5v13M8 13v8m8-8v8m-6 0v-3a2 2 0 0 1 4 0v3M12 5V1m-2 2h4M5 11h2m10 0h2',
 map:'m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16',
 play:'M6 4.2v15.6L20 12Z',
 pause:'M8 5v14M16 5v14',
 arch:'M5 21V10q0-5 7-8 7 3 7 8v11M8 21V11q0-4 4-5 4 1 4 5v10M2 21h20m-10-9v9',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M19 5l-1.4 1.4',
 sunset:'M2 17h20M5 20h14M6 17a6 6 0 0 1 12 0M3 12l1.5 1m16.5-1-1.5 1M12 3v5m-3-3 3 3 3-3',
 moon:'M20.8 14.2A9.1 9.1 0 0 1 9.8 3.3a9 9 0 1 0 11 10.9ZM17 2v6m-3-3h6',
 house:'M10 18v4h4v-4m-6 4v-5l4-3 4 3v5ZM8 12C-1 2 10-1 12 5c2-6 13-3 4 7m-4 0V5m-4 7 2 2m6-2-2 2',
 compare:'M12 3v18M8 5H3v14h5m8-14h5v14h-5M3 16l5-5m8 1 5 5M6.7 8h.1',
 look:'M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 book:'M12 5C9 3 6 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15M5 8h4m-4 4h3.3m6.7-4h4m-4 4h3.3',
 camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 compass:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 16l2-6 6-2-2 6Z',
 help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9.5 9a2.6 2.6 0 1 1 4.2 2L12 12.4V14m0 2.8v.2',
 walk:'M13 5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 1 0 0 3ZM6 12l1.5-3L12 7l3 4 3 1M12 7l-2 7-2 3-3 4m5-7 5 2 2 5',
 plane:'m3 12 18-9-6 18-4-8Zm8 1L21 3',
 close:'M6 6l12 12M6 18 18 6',
 next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',down:'m5 9 7 7 7-7',up:'m5 15 7-7 7 7',
 exit:'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',
 full:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',
 disk:'M5 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0M3 18l4-4 3 2 6-7 5 6M2 3h20v18H2Z',
 target:'M12 2v4m0 12v4M2 12h4m12 0h4M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
 out:'M6 18 19 5m0 9V5h-9'
}
export function icon(key){
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(marks[key]||marks.compass)+'"/></svg>'
}
export function button(id,mark,label,visible=false,css=''){
 return '<button type="button" title="'+label+'" aria-label="'+label+'" data-do="'+id+'" class="'+css+'">'+icon(mark)+(visible?'<span>'+label+'</span>':'')+'</button>'
}

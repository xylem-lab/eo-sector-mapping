/* ===========================================================================
   Shared component factory.

   The local stand-in for @/shared/components. Vanilla HTML has no import
   graph, so adoption is enforced by gate X8: a feature file that writes
   `<button` or a `.chip`/`.card`/`.badge` class of its own fails. Everything
   goes through here.

   Every function returns a markup STRING. Call sites escape their own data
   with C.esc before passing it in.
   =========================================================================== */
(function () {
  'use strict';

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function attrs(o) {
    return Object.keys(o || {}).filter(function (k) {
      return o[k] !== undefined && o[k] !== null && o[k] !== false;
    }).map(function (k) {
      return ' ' + k + '="' + esc(o[k] === true ? '' : o[k]) + '"';
    }).join('');
  }

  /* ---- Icons -------------------------------------------------------------
     Five size tiers, matching the Phosphor scale the portal uses. There is no
     sixth; an off-tier size is drift. Weight is always stated.
     micro 12 | compact 14 | standard 16 | control 20 | header 24          */

  var SIZES = { micro: 12, compact: 14, standard: 16, control: 20, header: 24 };

  var PATHS = {
    speaker: 'M8 2.5 4.8 5.3H2.5v5.4h2.3L8 13.5zM11 5.6a3.4 3.4 0 0 1 0 4.8M13.2 3.4a6.5 6.5 0 0 1 0 9.2',
    copy:    'M10.7 5.3V3.9a1.4 1.4 0 0 0-1.4-1.4H3.9a1.4 1.4 0 0 0-1.4 1.4v5.4a1.4 1.4 0 0 0 1.4 1.4h1.4',
    copyBox: 'M5.3 5.3h8.2v8.2H5.3z',
    pin:     'M5.6 1.8h4.8l-.8 4 2.2 2.1v1H4.2v-1l2.2-2.1zM8 8.9v5.3',
    chevron: 'm4 6 4 4 4-4',
    sun:     'M8 .9v2M8 13.1v2M.9 8h2M13.1 8h2M3 3l1.4 1.4M11.6 11.6 13 13M13 3l-1.4 1.4M4.4 11.6 3 13',
    moon:    'M13.5 9.6A6 6 0 0 1 6.4 2.5a6 6 0 1 0 7.1 7.1Z',
    arrow:   'm6 3 5 5-5 5'
  };

  function icon(name, tier, opts) {
    var o = opts || {};
    var px = SIZES[tier || 'standard'];
    var extra = name === 'copy'
      ? '<rect x="5.3" y="5.3" width="8.2" height="8.2" rx="1.4" stroke="currentColor" stroke-width="1.5" fill="none"/>'
      : '';
    var circle = name === 'sun'
      ? '<circle cx="8" cy="8" r="3.2" stroke="currentColor" stroke-width="1.5" fill="none"/>'
      : '';
    return '<svg width="' + px + '" height="' + px + '" viewBox="0 0 16 16" fill="none"' +
           (o.label ? ' role="img" aria-label="' + esc(o.label) + '"' : ' aria-hidden="true"') +
           '>' + extra + circle +
           '<path d="' + PATHS[name] + '" stroke="currentColor" stroke-width="1.5"' +
           ' stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  /* ---- Button ------------------------------------------------------------
     size: lg 36 | md 32 | sm 28. There is no fourth tier.
     variant: primary | secondary | ghost | link | link-accent               */

  function button(o) {
    o = o || {};
    var size = o.size || 'md';
    /* A count rides inside the button as a second, quieter span, the way a
       chip carries one. The name has to lead: "Commercial 23" read as one
       string put the figure in the same weight as the label, and a row of
       filters then read as a row of numbers. */
    var inner = (o.icon ? icon(o.icon, size === 'sm' ? 'micro' : 'compact') : '') +
                (o.label ? '<span>' + esc(o.label) + '</span>' : '') +
                (o.count === undefined || o.count === null
                  ? '' : '<span class="dsBtnCount">' + esc(o.count) + '</span>');
    return '<button type="button" class="dsBtn' + (o.className ? ' ' + o.className : '') + '"' +
           attrs({
             'data-variant': o.variant || 'secondary',
             'data-size': size,
             'data-icon-only': o.label ? null : 'true',
             'aria-pressed': o.pressed === undefined ? null : String(o.pressed),
             'aria-label': o.ariaLabel,
             'aria-controls': o.controls,
             'aria-expanded': o.expanded === undefined ? null : String(o.expanded),
             'title': o.title,
             'id': o.id,
             'disabled': o.disabled ? 'disabled' : null
           }) + Object.keys(o.data || {}).map(function (k) {
             return ' data-' + k + '="' + esc(o.data[k]) + '"';
           }).join('') + '>' + inner + '</button>';
  }

  /* ---- Chip --------------------------------------------------------------
     Passive metadata. sm 20 | md 24 | lg 32 (banner rows only). Label is
     12px regular at every tier; the ramp buys height, not type size.        */

  function chip(o) {
    o = o || {};
    return '<span class="dsChip"' + attrs({
      'data-tone': o.tone || 'neutral',
      'data-size': o.size || 'sm',
      'data-pressable': o.onClick ? 'true' : null,
      'role': o.onClick ? 'button' : null,
      'tabindex': o.onClick ? '0' : null
    }) + '>' + esc(o.label) +
      (o.count !== undefined ? '<span class="dsChipCount">' + esc(o.count) + '</span>' : '') +
      '</span>';
  }

  /* ---- Count badge -------------------------------------------------------
     Counts and people only. Never hand-rolled, never nested inside a chip.  */

  function badge(n) {
    return '<span class="dsBadge">' + esc(n) + '</span>';
  }

  /* ---- Attention marks ---------------------------------------------------
     unread: something new to read, clears when opened.
     pin:    a standing condition, clears never.
     The mark trails its label.                                              */

  function mark(kind) {
    return '<span class="dsMark" data-kind="' + esc(kind) + '" aria-hidden="true"></span>';
  }

  function pin(label) {
    return '<span class="dsPin" role="img" aria-label="' + esc(label || 'Standing reading') + '">' +
           icon('pin', 'micro') + '</span>';
  }

  /* ---- Level meter -------------------------------------------------------
     Four segments filled to the reading, so nine districts compare down a
     column without reading nine words.                                      */

  function meter(tone, filled) {
    var seg = '';
    for (var i = 0; i < 4; i++) {
      seg += '<i' + (i < filled ? ' data-on="true"' : '') + '></i>';
    }
    return '<span class="dsMeter" data-tone="' + esc(tone) + '" aria-hidden="true">' + seg + '</span>';
  }

  /* ---- Stat --------------------------------------------------------------
     A figure never ships without its source. The script cites every number
     inline; a tile that drops the citation is less honest than the script.  */

  function stat(o) {
    return '<div class="dsStat">' +
           '<span class="dsStatValue">' + esc(o.value) + '</span>' +
           '<span class="dsStatLabel">' + esc(o.label) + '</span>' +
           (o.cite ? '<span class="dsStatCite">' + esc(o.cite) + '</span>' : '') +
           '</div>';
  }

  /* ---- Card --------------------------------------------------------------
     An expandable card is a TRIGGER and a PANEL as siblings inside the card,
     never an action nested in the trigger. Nesting one interactive control
     inside another is invalid HTML: the parser closes the outer button and
     the card breaks open.                                                   */

  function card(o) {
    o = o || {};
    return '<article class="dsCard' + (o.className ? ' ' + o.className : '') + '"' +
           attrs({ 'id': o.id }) +
           Object.keys(o.data || {}).map(function (k) {
             return ' data-' + k + '="' + esc(o.data[k]) + '"';
           }).join('') +
           (o.style ? ' style="' + esc(o.style) + '"' : '') +
           '>' + (o.children || '') + '</article>';
  }

  function segmented(buttons) {
    return '<div class="dsSeg" role="group">' + buttons.join('') + '</div>';
  }

  function toolbar(children) {
    return '<div class="dsToolbar">' + children.join('') + '</div>';
  }

  /* ---- Disclosure ---------------------------------------------------------
     A header you press and a panel it opens, as SIBLINGS. This is the only
     way to build one, which is what makes "no nested interactive elements"
     structurally true rather than a thing to remember: the action lives in
     the panel, so it is never inside the trigger.

     Nesting a button in a button is invalid HTML. The parser closes the outer
     one at the inner tag, the card breaks open, and the action escapes it.  */

  function disclosure(o) {
    var panelId = 'panel-' + o.id;
    return '<button type="button" class="dsTrigger" aria-expanded="false"' +
             ' aria-controls="' + esc(panelId) + '">' + (o.head || '') + '</button>' +
           '<div class="dsPanel" id="' + esc(panelId) + '" hidden>' + (o.panel || '') + '</div>';
  }

  /* ---- Nav row ------------------------------------------------------------
     A sidebar row goes somewhere, so its label is link text and its selected
     state is the 8% terracotta wash, never a raised tile or a grey step.
     Written as --nav-selected-*, so one edit reaches every sidebar.        */

  /* `media` puts a 24px mark before the label: a logo when one exists, the
     initials when one does not, so a list never goes ragged where a mark is
     missing. `highlight` is the physical-highlighter state for the ONE row
     that answers the question the page is asking. It is not a status and it
     does not recolour the label: a highlighter leaves the ink black. */
  function media(o) {
    o = o || {};
    if (o.logo) {
      return '<span class="dsNavMedia"><img src="' + esc(o.logo) + '" alt="" loading="lazy"></span>';
    }
    if (o.mono) {
      return '<span class="dsNavMedia" data-mono="true">' + esc(o.mono) + '</span>';
    }
    return '';
  }

  function navItem(o) {
    var mark = media(o);
    var text = '<span class="dsNavName">' + esc(o.name) + '</span>' +
               (o.meta
                 ? '<span class="dsNavMeta">' + (o.flag || '') + esc(o.meta) + '</span>'
                 : '');
    return '<button type="button" class="dsNavItem"' + attrs({
      'aria-current': o.current ? 'true' : 'false',
      'data-key': o.key,
      'data-media': mark ? 'true' : null,
      'data-highlight': o.highlight ? 'true' : null
    }) + '>' + mark +
      (mark ? '<span class="dsNavText">' + text + '</span>' : text) +
      (o.highlight ? pin(o.highlight === true ? null : o.highlight) : '') +
      '</button>';
  }

  /* ---- Definition row -----------------------------------------------------
     A glossary term and what it means. Two stacked lines, so it takes the
     reading tier, not the single-line tier.                                */

  function defRow(o) {
    return '<div class="dsDef"' + attrs({ 'data-entry': o.key }) + '>' +
           '<dt class="dsDefTerm">' + esc(o.term) + '</dt>' +
           '<dd class="dsDefBody">' + esc(o.body) + '</dd></div>';
  }

  /* ---- Fact row -----------------------------------------------------------
     A labelled figure with its note. Same shape as the metadata row in the
     portal's inspector: label above, value, then the source line.          */

  function factRow(o) {
    return '<div class="dsFact">' +
           '<span class="dsFactKey">' + esc(o.k) + '</span>' +
           '<span class="dsFactValue">' + esc(o.v) + '</span>' +
           '<span class="dsFactNote">' + esc(o.n) + '</span></div>';
  }

  window.C = {
    esc: esc, icon: icon, button: button, chip: chip, badge: badge,
    mark: mark, pin: pin, meter: meter, stat: stat, card: card,
    segmented: segmented, toolbar: toolbar, SIZES: SIZES,
    navItem: navItem, media: media, defRow: defRow, factRow: factRow,
    disclosure: disclosure
  };
})();

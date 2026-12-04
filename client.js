window.__ModuleLoader__.load({
  id: '@ml-hub476/b-dsh-skills-browser',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } = React

    /** The sidebar row id and the matching key of the main panel it opens. */
    const PANEL_ID = 'skills-browser'
    /** Locale dictionary namespace owned by this plugin. */
    const NS = 'skillsBrowser'
    const REQUEST_HEADERS = { 'x-dsh-skills-browser': '1' }
    const GROUP_ORDER = ['personal', 'project', 'bundled', 'creator', 'plugin', 'other']
    const GROUP_LABEL_KEY = {
      personal: 'groupPersonal',
      project: 'groupProject',
      bundled: 'groupBundled',
      creator: 'groupCreator',
      plugin: 'groupPlugin',
      other: 'groupOther',
    }

    /** Simplified Chinese copy, with the same keys as the English dictionary. */
    const zh = {
      panel: '技能',
      title: '技能',
      intro: '智能体可以加载的所有可复用指令：它们是什么、放在哪里、什么时候会用上。',
      search: '筛选技能',
      searchPlaceholder: '按名称、描述或路径筛选',
      refresh: '刷新',
      refreshing: '正在刷新…',
      tip: '提示：在输入框中输入 / 可以自己加载技能，也可以直接按名称让我加载。',
      loading: '正在读取技能…',
      readError: '无法读取技能列表。',
      retry: '重试',
      unavailable: '此应用中没有运行技能注册表，所以无法显示列表。',
      unavailableHint: '安装这个插件后请重启 DeepSeek Harness，或检查当前 profile。',
      oneSkill: '1 个技能',
      skillsCount: '{n} 个技能',
      allSkills: '全部技能',
      filterLabel: '按来源筛选',
      clearFilters: '清除筛选',
      groupPersonal: '个人 — 你的 Mac',
      groupProject: '当前项目',
      groupBundled: 'DeepSeek Harness 内置',
      groupCreator: '创建者模式 — 插件技能',
      tagCreatorOnly: '仅创建者模式',
      tagElsewhere: '仅其他预设',
      hintCreatorOnly: '此技能随创建者模式提供，当前会话不会加载。',
      hintElsewhere: '此技能属于其他智能体预设，当前会话不会加载。',
      creatorHint: '只在创建者模式的会话中加载；仍然可以在这里查看和打开文件。',
      presetHint: '不属于当前会话的智能体预设；仍然可以在这里查看。',
      edit: '编辑',
      readOnly: '只读',
      hintReadOnly: '此文件随应用提供，不能在这里编辑。',
      editingFile: '正在编辑指令',
      editorLoading: '正在读取文件…',
      editorLoadFailed: '无法读取该文件。',
      editorHint: '编辑完整的 SKILL.md。请保留 --- 开头的头部信息，并保持 name 行不变。',
      save: '保存',
      saving: '正在保存…',
      saved: '已保存',
      cancel: '取消',
      reloadFromDisk: '从磁盘重新加载',
      unsaved: '有未保存的修改',
      saveShortcut: '⌘S 保存',
      conflict: '文件已在磁盘上更改，请重新加载后再保存。',
      groupPlugin: '由插件提供',
      groupOther: '其他来源',
      empty: '还没有安装技能',
      emptyHint: '在 ~/.dsh/skills/<名称>/SKILL.md 创建一个，或让我写一个。',
      noMatch: '没有匹配这个筛选的技能。',
      rootsTitle: '技能存放在哪里',
      rootsHint: '每个技能下方也会显示它自己的文件。',
      rootMissing: '还未创建',
      copyPath: '复制路径',
      copied: '已复制',
      copyFailed: '无法复制到剪贴板。',
      reveal: '在访达中显示',
      revealFailed: '无法打开访达：{message}',
      showInstructions: '显示指令',
      hideInstructions: '隐藏指令',
      instructionsLoading: '正在加载指令…',
      instructionsFailed: '无法读取该指令。',
      instructionsRetry: '重试',
      truncated: '文件很大，这里只显示前半部分。',
      whenToUseLabel: '何时使用：',
      edited: '修改于 {date}',
      tagAuto: '自动',
      tagManual: '手动',
      tagAgent: '仅智能体',
      tagHidden: '隐藏',
      hintAuto: '任务匹配时，智能体可以自行加载此技能。',
      hintManual: '只有在输入框输入 /{name} 时才会加载。',
      hintAgent: '智能体可以加载，但 / 菜单中不显示。',
      hintHidden: '智能体和 / 菜单都无法加载此技能。',
      copyName: '复制 /{name}',
      dismiss: '关闭',
      incomplete: '有部分技能来源读取失败，这个列表可能不完整。',
    }

    /** English copy; also the fallback when a key is missing. */
    const en = {
      panel: 'Skills',
      title: 'Skills',
      intro: 'Every reusable instruction set the agent can load: what it does, where it lives, and when it applies.',
      search: 'Filter skills',
      searchPlaceholder: 'Filter by name, description, or path',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      tip: 'Tip: type / in the message box to load a skill yourself, or just ask for it by name.',
      loading: 'Reading your skills…',
      readError: 'The skills list could not be read.',
      retry: 'Try again',
      unavailable: 'The skill registry is not running in this app, so the list cannot be shown.',
      unavailableHint: 'Restart DeepSeek Harness after installing this plugin, or check the active profile.',
      oneSkill: '1 skill',
      skillsCount: '{n} skills',
      allSkills: 'All skills',
      filterLabel: 'Filter by source',
      clearFilters: 'Clear filters',
      groupPersonal: 'Personal — your Mac',
      groupProject: 'This project',
      groupBundled: 'Bundled with DeepSeek Harness',
      groupCreator: 'Creator mode — plugin skills',
      tagCreatorOnly: 'Creator chats only',
      tagElsewhere: 'Other preset only',
      hintCreatorOnly: 'This skill ships for Creator-mode chats and does not load in this chat.',
      hintElsewhere: 'This skill belongs to another agent preset and does not load in this chat.',
      creatorHint: 'Loads only in chats using the Creator preset; you can still read it here and open its file.',
      presetHint: 'Not part of this chat’s agent preset; you can still read it here.',
      edit: 'Edit',
      readOnly: 'Read-only',
      hintReadOnly: 'This file ships with the app and cannot be edited here.',
      editingFile: 'Editing instructions',
      editorLoading: 'Reading the file…',
      editorLoadFailed: 'The file could not be read.',
      editorHint: 'Edit the whole SKILL.md. Keep the --- frontmatter and the name line unchanged.',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved',
      cancel: 'Cancel',
      reloadFromDisk: 'Reload from disk',
      unsaved: 'Unsaved changes',
      saveShortcut: '⌘S to save',
      conflict: 'The file changed on disk. Reload it before saving.',
      groupPlugin: 'Provided by a plugin',
      groupOther: 'Other sources',
      empty: 'No skills installed yet',
      emptyHint: 'Create ~/.dsh/skills/<name>/SKILL.md, or ask me to write one.',
      noMatch: 'No skill matches this filter.',
      rootsTitle: 'Where skills live',
      rootsHint: 'Each skill below also shows its own file.',
      rootMissing: 'not created yet',
      copyPath: 'Copy path',
      copied: 'Copied',
      copyFailed: 'Could not copy to the clipboard.',
      reveal: 'Show in Finder',
      revealFailed: 'Could not open Finder: {message}',
      showInstructions: 'Show instructions',
      hideInstructions: 'Hide instructions',
      instructionsLoading: 'Loading instructions…',
      instructionsFailed: 'Those instructions could not be read.',
      instructionsRetry: 'Retry',
      truncated: 'This file is large, so only the first part is shown here.',
      whenToUseLabel: 'When to use:',
      edited: 'Edited {date}',
      tagAuto: 'Auto',
      tagManual: 'Manual',
      tagAgent: 'Agent only',
      tagHidden: 'Hidden',
      hintAuto: 'The agent may load this skill on its own when a task matches.',
      hintManual: 'Loads only when you type /{name} in the message box.',
      hintAgent: 'The agent can load this skill, but it is hidden from the / menu.',
      hintHidden: 'Neither the agent nor the / menu can load this skill.',
      copyName: 'Copy /{name}',
      dismiss: 'Dismiss',
      incomplete: 'Some skill sources could not be read, so this list may be incomplete.',
    }

    /** All styling lives here; class names are prefixed to stay out of the app's way. */
    const STYLES = `
      .dskb-page { box-sizing: border-box; height: 100%; overflow: auto; padding: 28px clamp(20px, 4vw, 48px) 48px; color: var(--dsw-alias-label-primary); }
      .dskb-inner { display: flex; flex-direction: column; gap: 20px; max-width: 960px; margin: 0 auto; }
      .dskb-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; flex-wrap: wrap; }
      .dskb-heading { min-width: 0; }
      .dskb-title { margin: 0; font-size: 24px; line-height: 1.3; font-weight: 600; letter-spacing: -0.01em; }
      .dskb-intro { margin: 6px 0 0; max-width: 580px; font-size: 13.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
      .dskb-tools { display: flex; align-items: center; gap: 8px; }
      .dskb-search { display: flex; align-items: center; gap: 8px; min-width: 250px; height: 34px; padding: 0 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); }
      .dskb-search:focus-within { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
      .dskb-search input { flex: 1; min-width: 0; border: none; outline: none; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13.5px; }
      .dskb-search input::placeholder { color: var(--dsw-alias-label-secondary); opacity: .8; }
      .dskb-btn { display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; cursor: pointer; white-space: nowrap; }
      .dskb-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
      .dskb-btn:disabled { opacity: .5; cursor: default; }
      .dskb-btn:focus-visible, .dskb-link:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .dskb-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding-bottom: 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .dskb-chip { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; white-space: nowrap; }
      .dskb-chip:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
      .dskb-chip:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .dskb-chip-active { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); font-weight: 600; }
      .dskb-chip-count { min-width: 16px; padding: 0 5px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: inherit; font-size: 11px; line-height: 16px; text-align: center; }
      .dskb-chip-active .dskb-chip-count { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); }
      .dskb-group { display: flex; flex-direction: column; gap: 10px; }
      .dskb-group-head { display: flex; align-items: baseline; gap: 8px; margin-top: 8px; }
      .dskb-group-title { margin: 0; font-size: 12px; line-height: 18px; font-weight: 600; letter-spacing: .03em; text-transform: uppercase; color: var(--dsw-alias-label-secondary); }
      .dskb-group-count { font-size: 12px; color: var(--dsw-alias-label-secondary); opacity: .8; }
      .dskb-card { display: flex; flex-direction: column; gap: 9px; padding: 14px 16px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
      .dskb-card-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .dskb-name { font-family: var(--ds-font-family-code); font-size: 13px; font-weight: 600; line-height: 22px; }
      .dskb-tag { padding: 0 7px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 18px; white-space: nowrap; cursor: help; }
      .dskb-tag-auto { color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
      .dskb-tag-hidden { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }
      .dskb-tag-elsewhere { color: var(--dsw-alias-label-secondary); background: transparent; border: 1px dashed var(--dsw-alias-border-l2, var(--dsw-alias-border-l1)); }
      .dskb-tag-readonly { color: var(--dsw-alias-label-secondary); background: transparent; border: 1px dashed var(--dsw-alias-border-l2, var(--dsw-alias-border-l1)); }
      .dskb-group-note { margin: 0 0 2px; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
      .dskb-edited { margin-left: auto; font-size: 11.5px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
      .dskb-desc { margin: 0; font-size: 13.5px; line-height: 1.55; }
      .dskb-when { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
      .dskb-when b { color: var(--dsw-alias-label-primary); font-weight: 600; }
      .dskb-pathrow { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; color: var(--dsw-alias-label-secondary); }
      .dskb-path { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 2px 8px; border-radius: 6px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-family: var(--ds-font-family-code); font-size: 11.5px; line-height: 20px; overflow-wrap: anywhere; }
      .dskb-link { padding: 2px 4px; border: none; border-radius: 5px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }
      .dskb-link:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
      .dskb-link.copied { color: var(--dsw-alias-brand-primary); }
      .dskb-footrow { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
      .dskb-toggle { display: inline-flex; align-items: center; gap: 4px; }
      .dskb-detail { display: flex; flex-direction: column; gap: 6px; }
      .dskb-code { margin: 0; max-height: 360px; overflow: auto; padding: 12px 14px; border-radius: 9px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-family: var(--ds-font-family-code); font-size: 12px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
      .dskb-detail-hint { margin: 0; font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
      .dskb-editor { display: flex; flex-direction: column; gap: 8px; padding-top: 4px; }
      .dskb-editor-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .dskb-editor-title { font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
      .dskb-textarea { box-sizing: border-box; width: 100%; min-height: 280px; max-height: 60vh; resize: vertical; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-family: var(--ds-font-family-code); font-size: 12px; line-height: 1.6; tab-size: 2; }
      .dskb-textarea:focus { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
      .dskb-editor-hint { margin: 0; font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
      .dskb-editor-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .dskb-editor-shortcut { margin-left: auto; font-size: 11px; color: var(--dsw-alias-label-secondary); }
      .dskb-btn-primary { border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary-inverted, #fff); }
      .dskb-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-brand-primary); opacity: .9; }
      .dskb-saved { font-size: 12px; color: var(--dsw-alias-brand-primary); }
      .dskb-detail-error { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 12.5px; color: var(--dsw-alias-state-error-primary); }
      .dskb-note { padding: 11px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); font-size: 13px; line-height: 1.55; }
      .dskb-note-bad { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l1)); }
      .dskb-alert { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .dskb-empty { padding: 22px 18px; border: 1px dashed var(--dsw-alias-border-l2, var(--dsw-alias-border-l1)); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
      .dskb-empty-title { margin: 0; font-size: 14px; font-weight: 600; }
      .dskb-empty-hint { margin: 6px 0 0; font-size: 12.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
      .dskb-roots { padding-top: 14px; border-top: 1px solid var(--dsw-alias-border-l1); }
      .dskb-roots summary { cursor: pointer; font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
      .dskb-roots-hint { margin: 8px 0 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .dskb-roots ul { display: flex; flex-direction: column; gap: 6px; margin: 10px 0 0; padding: 0; list-style: none; }
      .dskb-roots li { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; }
      .dskb-root-label { min-width: 168px; color: var(--dsw-alias-label-secondary); }
      .dskb-root-meta { color: var(--dsw-alias-label-secondary); opacity: .8; font-size: 11.5px; }
      .dskb-tip { margin: 2px 0 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
      .dskb-skeleton { display: flex; flex-direction: column; gap: 10px; }
      .dskb-skel { height: 94px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); animation: dskb-pulse 1.4s ease-in-out infinite; }
      @keyframes dskb-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .55; } }
      @media (prefers-reduced-motion: reduce) { .dskb-skel { animation: none; } }
      @media (max-width: 680px) {
        .dskb-page { padding: 20px 16px 40px; }
        .dskb-head { flex-direction: column; align-items: stretch; }
        .dskb-tools { width: 100%; }
        .dskb-search { flex: 1; min-width: 0; }
        .dskb-edited { display: none; }
        .dskb-root-label { min-width: 0; }
      }
    `

    /** @returns one inline SVG icon at the requested size. */
    function icon(size, children) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          focusable: 'false',
        },
        children,
      )
    }
    function IconBook({ size = 18 }) {
      return icon(size, [
        h('path', { key: 'a', d: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z' }),
        h('path', { key: 'b', d: 'M4 18.5A2.5 2.5 0 0 1 6.5 16H19' }),
        h('path', { key: 'c', d: 'M9 8h6' }),
      ])
    }
    function IconSearch({ size = 15 }) {
      return icon(size, [h('circle', { key: 'a', cx: 11, cy: 11, r: 6.5 }), h('path', { key: 'b', d: 'M16 16l4 4' })])
    }
    function IconRefresh({ size = 15 }) {
      return icon(size, [h('path', { key: 'a', d: 'M20 12a8 8 0 1 1-2.3-5.6' }), h('path', { key: 'b', d: 'M20 4v4h-4' })])
    }
    function IconFolder({ size = 13 }) {
      return icon(size, [
        h('path', { key: 'a', d: 'M3 7.5A2.5 2.5 0 0 1 5.5 5h3l2 2h8A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z' }),
      ])
    }
    function IconChevron({ size = 13, open = false }) {
      return icon(size, [h('path', { key: 'a', d: open ? 'M6 9l6 6 6-6' : 'M9 6l6 6-6 6' })])
    }

    /** @returns a plain message for any thrown value. */
    function messageOf(error) {
      if (error instanceof Error && error.message.length > 0) return error.message
      return String(error)
    }

    /** @returns both halves of an N-of-something label. */
    function countLabel(t, count) {
      return count === 1 ? t('oneSkill') : t('skillsCount', { n: count })
    }

    /** @returns the normalized shelf of one skill. */
    function groupOf(skill) {
      return GROUP_ORDER.includes(skill.group) ? skill.group : 'other'
    }

    /** @returns a short local date, or an empty string. */
    function formatDate(iso) {
      const value = new Date(String(iso ?? ''))
      if (Number.isNaN(value.getTime())) return ''
      return value.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    }

    /** Copy through the clipboard API, with a selection fallback. */
    async function copyText(text) {
      try {
        if (navigator.clipboard !== undefined && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(text)
          return true
        }
      } catch {
        /* fall back to the selection route */
      }
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.top = '-1000px'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const ok = typeof document.execCommand === 'function' && document.execCommand('copy')
        area.remove()
        return ok === true
      } catch {
        return false
      }
    }

    /** A hook that behaves like useSessions when the app does not supply it. */
    const EMPTY_SESSIONS = { ids: [], byId: {}, current: undefined }
    function subscribeNothing() {
      return () => {}
    }
    function useNoSessions(selector) {
      return useSyncExternalStore(
        subscribeNothing,
        () => selector(EMPTY_SESSIONS),
        () => selector(EMPTY_SESSIONS),
      )
    }

    /**
     * Read the catalog for one workspace.
     * @param cwd - the current Session workspace, when there is one.
     * @returns the panel state plus a reload action.
     */
    function useInventory(cwd, sessionId) {
      const [nonce, setNonce] = useState(0)
      const [state, setState] = useState({ phase: 'loading', skills: [], roots: [], complete: true, error: '' })
      const reload = useCallback(() => setNonce((value) => value + 1), [])
      const patchSkill = useCallback((name, patch) => {
        setState((previous) => ({
          ...previous,
          skills: previous.skills.map((skill) => (skill.name === name ? { ...skill, ...patch } : skill)),
        }))
      }, [])
      useEffect(() => {
        let live = true
        const controller = new AbortController()
        setState((previous) => ({
          ...previous,
          phase: previous.skills.length > 0 ? 'refreshing' : 'loading',
          error: '',
        }))
        const params = new URLSearchParams()
        if (cwd !== undefined) params.set('cwd', cwd)
        if (sessionId !== undefined) params.set('sessionId', sessionId)
        const query = params.toString()
        fetch(`/skills-browser/list${query.length > 0 ? `?${query}` : ''}`, {
          headers: REQUEST_HEADERS,
          signal: controller.signal,
          cache: 'no-store',
        })
          .then(async (response) => {
            const body = await response.json().catch(() => ({}))
            if (!response.ok) throw new Error(body?.error || `HTTP ${response.status}`)
            return body
          })
          .then((body) => {
            if (!live) return
            setState({
              phase: body.available === false ? 'unavailable' : 'ready',
              skills: Array.isArray(body.skills) ? body.skills : [],
              roots: Array.isArray(body.roots) ? body.roots : [],
              complete: body.complete !== false,
              error: '',
            })
          })
          .catch((error) => {
            if (!live || error?.name === 'AbortError') return
            setState((previous) => ({ ...previous, phase: 'error', error: messageOf(error) }))
          })
        return () => {
          live = false
          controller.abort()
        }
      }, [cwd, sessionId, nonce])
      return { ...state, reload, patchSkill }
    }

    /** @returns the tag text and tooltip for a skill's invocation policy. */
    function invocationTag(t, skill) {
      if (!skill.modelInvocable && skill.userInvocable) {
        return { className: '', label: t('tagManual'), hint: t('hintManual', { name: skill.name }) }
      }
      if (skill.modelInvocable && !skill.userInvocable) {
        return { className: '', label: t('tagAgent'), hint: t('hintAgent') }
      }
      if (!skill.modelInvocable && !skill.userInvocable) {
        return { className: 'dskb-tag-hidden', label: t('tagHidden'), hint: t('hintHidden') }
      }
      return { className: 'dskb-tag-auto', label: t('tagAuto'), hint: t('hintAuto') }
    }

    /** @returns the tag for a skill that is not part of this chat, or null. */
    function availabilityTag(t, skill) {
      if (skill.availableHere !== false) return null
      if (skill.group === 'creator') {
        return { className: 'dskb-tag-elsewhere', label: t('tagCreatorOnly'), hint: t('hintCreatorOnly') }
      }
      return { className: 'dskb-tag-elsewhere', label: t('tagElsewhere'), hint: t('hintElsewhere') }
    }

    /** One clickable source filter. */
    function FilterChip({ active, label, count, onClick }) {
      return h(
        'button',
        {
          type: 'button',
          className: `dskb-chip${active ? ' dskb-chip-active' : ''}`,
          'aria-pressed': active,
          onClick,
        },
        h('span', { className: 'dskb-chip-label' }, label),
        h('span', { className: 'dskb-chip-count' }, String(count)),
      )
    }

    /** One expandable skill row. */
    function SkillCard({ skill, cwd, sessionId, t, copied, onCopy, onReveal, onSaved }) {
      const [open, setOpen] = useState(false)
      const [detail, setDetail] = useState(null)
      const [detailError, setDetailError] = useState('')
      const [editing, setEditing] = useState(false)
      const [source, setSource] = useState(null)
      const [sourceError, setSourceError] = useState('')
      const [draft, setDraft] = useState('')
      const [saving, setSaving] = useState(false)
      const [saveError, setSaveError] = useState('')
      const [saved, setSaved] = useState('')
      const detailId = useId()
      const textareaRef = useRef(null)
      const tag = invocationTag(t, skill)
      const availability = availabilityTag(t, skill)
      useEffect(() => {
        if (!open || detail !== null || detailError.length > 0) return
        let live = true
        const query = new URLSearchParams({ name: skill.name })
        if (cwd !== undefined) query.set('cwd', cwd)
        if (sessionId !== undefined) query.set('sessionId', sessionId)
        if (typeof skill.path === 'string' && skill.path.length > 0) query.set('path', skill.path)
        fetch(`/skills-browser/detail?${query.toString()}`, { headers: REQUEST_HEADERS, cache: 'no-store' })
          .then(async (response) => {
            const body = await response.json().catch(() => ({}))
            if (!response.ok) throw new Error(body?.error || `HTTP ${response.status}`)
            return body
          })
          .then((body) => {
            if (live) setDetail(body)
          })
          .catch((error) => {
            if (!live) return
            setDetail(null)
            setDetailError(messageOf(error))
          })
        return () => {
          live = false
        }
      }, [open, detail, detailError, skill.name, cwd, sessionId])

      useEffect(() => {
        if (!editing || source !== null || sourceError.length > 0) return
        let live = true
        const query = new URLSearchParams({ name: skill.name })
        if (cwd !== undefined) query.set('cwd', cwd)
        if (sessionId !== undefined) query.set('sessionId', sessionId)
        if (typeof skill.path === 'string' && skill.path.length > 0) query.set('path', skill.path)
        fetch(`/skills-browser/source?${query.toString()}`, { headers: REQUEST_HEADERS, cache: 'no-store' })
          .then(async (response) => {
            const body = await response.json().catch(() => ({}))
            if (!response.ok) throw new Error(body?.error || `HTTP ${response.status}`)
            return body
          })
          .then((body) => {
            if (!live) return
            setSource(body)
            setDraft(String(body.content ?? ''))
          })
          .catch((error) => {
            if (!live) return
            setSource(null)
            setSourceError(messageOf(error))
          })
        return () => {
          live = false
        }
      }, [editing, source, sourceError, skill.name, skill.path, cwd, sessionId])

      useEffect(() => {
        if (editing && source !== null && textareaRef.current !== null) textareaRef.current.focus()
      }, [editing, source])

      const save = useCallback(async () => {
        if (source === null || saving || draft === source.content) return
        setSaving(true)
        setSaveError('')
        try {
          const response = await fetch('/skills-browser/save', {
            method: 'POST',
            headers: { ...REQUEST_HEADERS, 'content-type': 'application/json' },
            body: JSON.stringify({
              name: skill.name,
              path: source.path ?? skill.path,
              content: draft,
              etag: source.etag,
              cwd,
              sessionId,
            }),
          })
          const body = await response.json().catch(() => ({}))
          if (!response.ok || body.ok !== true) {
            throw new Error(response.status === 409 ? t('conflict') : body?.error || `HTTP ${response.status}`)
          }
          setSource({ content: draft, etag: body.etag ?? '', path: body.path ?? source.path })
          setDetail({ content: String(body.body ?? ''), truncated: false })
          setEditing(false)
          setSaved(t('saved'))
          window.setTimeout(() => setSaved((value) => (value === t('saved') ? '' : value)), 2000)
          if (typeof onSaved === 'function' && typeof body.description === 'string') {
            onSaved(skill.name, {
              description: body.description,
              whenToUse: body.whenToUse ?? null,
              bytes: body.bytes ?? null,
              modifiedAt: body.modifiedAt ?? null,
              editable: true,
            })
          }
        } catch (error) {
          setSaveError(messageOf(error))
        } finally {
          setSaving(false)
        }
      }, [cwd, draft, onSaved, saving, sessionId, skill.name, skill.path, source, t])

      const openEditor = () => {
        setOpen(false)
        setSource(null)
        setSourceError('')
        setSaveError('')
        setEditing(true)
      }
      const cancelEdit = () => {
        if (saving) return
        setEditing(false)
        setSaveError('')
        setDraft(source === null ? '' : source.content)
      }
      const reloadSource = () => {
        if (saving) return
        setSource(null)
        setSourceError('')
        setSaveError('')
      }
      const dirty = source !== null && draft !== source.content
      const pathKey = `path:${skill.name}`
      const nameKey = `name:${skill.name}`
      return h(
        'article',
        { className: 'dskb-card' },
        h(
          'div',
          { className: 'dskb-card-head' },
          h('span', { className: 'dskb-name' }, skill.name),
          h('span', { className: `dskb-tag ${tag.className}`.trim(), title: tag.hint }, tag.label),
          availability
            ? h('span', { className: `dskb-tag ${availability.className}`.trim(), title: availability.hint }, availability.label)
            : null,
          skill.editable === false
            ? h('span', { className: 'dskb-tag dskb-tag-readonly', title: t('hintReadOnly') }, t('readOnly'))
            : null,
          skill.modifiedAt ? h('span', { className: 'dskb-edited' }, t('edited', { date: formatDate(skill.modifiedAt) })) : null,
        ),
        h('p', { className: 'dskb-desc' }, skill.description),
        skill.whenToUse
          ? h('p', { className: 'dskb-when' }, h('b', null, t('whenToUseLabel')), ' ', skill.whenToUse)
          : null,
        skill.path
          ? h(
              'div',
              { className: 'dskb-pathrow' },
              h(IconFolder, { size: 13 }),
              h('code', { className: 'dskb-path', title: skill.path }, skill.displayPath || skill.path),
              h(
                'button',
                {
                  type: 'button',
                  className: `dskb-link${copied === pathKey ? ' copied' : ''}`,
                  onClick: () => onCopy(pathKey, skill.path),
                },
                copied === pathKey ? t('copied') : t('copyPath'),
              ),
              h('button', { type: 'button', className: 'dskb-link', onClick: () => onReveal(skill) }, t('reveal')),
            )
          : null,
        editing
          ? h(
              'div',
              { className: 'dskb-editor' },
              sourceError.length > 0
                ? h(
                    'p',
                    { className: 'dskb-detail-error', role: 'alert' },
                    t('editorLoadFailed'),
                    ' ',
                    h('button', { type: 'button', className: 'dskb-link', onClick: reloadSource }, t('retry')),
                  )
                : source === null
                  ? h('p', { className: 'dskb-detail-hint' }, t('editorLoading'))
                  : h(
                      React.Fragment,
                      null,
                      h(
                        'div',
                        { className: 'dskb-editor-head' },
                        h('span', { className: 'dskb-editor-title' }, t('editingFile')),
                        h('code', { className: 'dskb-path', title: source.path }, skill.displayPath || source.path || skill.path),
                        dirty ? h('span', { className: 'dskb-editor-hint' }, t('unsaved')) : null,
                      ),
                      h('textarea', {
                        ref: textareaRef,
                        className: 'dskb-textarea',
                        value: draft,
                        spellCheck: false,
                        'aria-label': t('editingFile'),
                        onChange: (event) => setDraft(event.target.value),
                        onKeyDown: (event) => {
                          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
                            event.preventDefault()
                            void save()
                          }
                        },
                      }),
                      h('p', { className: 'dskb-editor-hint' }, t('editorHint')),
                      saveError.length > 0 ? h('p', { className: 'dskb-detail-error', role: 'alert' }, saveError) : null,
                      h(
                        'div',
                        { className: 'dskb-editor-actions' },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dskb-btn dskb-btn-primary',
                            disabled: saving || !dirty,
                            onClick: () => {
                              void save()
                            },
                          },
                          saving ? t('saving') : t('save'),
                        ),
                        h('button', { type: 'button', className: 'dskb-link', disabled: saving, onClick: cancelEdit }, t('cancel')),
                        h('button', { type: 'button', className: 'dskb-link', disabled: saving, onClick: reloadSource }, t('reloadFromDisk')),
                        h('span', { className: 'dskb-editor-shortcut' }, t('saveShortcut')),
                      ),
                    ),
            )
          : null,
        editing
          ? null
          : h(
          'div',
          { className: 'dskb-footrow' },
          skill.editable
            ? h('button', { type: 'button', className: 'dskb-link', onClick: openEditor }, t('edit'))
            : null,
          h(
            'button',
            {
              type: 'button',
              className: 'dskb-link dskb-toggle',
              'aria-expanded': open,
              'aria-controls': detailId,
              onClick: () => setOpen((value) => !value),
            },
            h(IconChevron, { size: 13, open }),
            open ? t('hideInstructions') : t('showInstructions'),
          ),
          h(
            'button',
            {
              type: 'button',
              className: `dskb-link${copied === nameKey ? ' copied' : ''}`,
              onClick: () => onCopy(nameKey, `/${skill.name}`),
            },
            copied === nameKey ? t('copied') : t('copyName', { name: skill.name }),
          ),
          saved.length > 0 ? h('span', { className: 'dskb-saved', role: 'status' }, saved) : null,
        ),
        open
          ? h(
              'div',
              { className: 'dskb-detail', id: detailId },
              detailError.length > 0
                ? h(
                    'p',
                    { className: 'dskb-detail-error', role: 'alert' },
                    t('instructionsFailed'),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'dskb-link',
                        onClick: () => {
                          setDetailError('')
                          setDetail(null)
                        },
                      },
                      t('instructionsRetry'),
                    ),
                  )
                : detail === null
                  ? h('p', { className: 'dskb-detail-hint' }, t('instructionsLoading'))
                  : h(
                      React.Fragment,
                      null,
                      h('pre', { className: 'dskb-code' }, detail.content),
                      detail.truncated ? h('p', { className: 'dskb-detail-hint' }, t('truncated')) : null,
                    ),
            )
          : null,
      )
    }

    /** The full Skills page. */
    function SkillsPanel(props) {
      const t = props.t
      const titleId = useId()
      const useSessions = typeof props.useSessions === 'function' ? props.useSessions : useNoSessions
      const sessionId = useSessions((state) => state.current)
      const cwd = useSessions((state) => (state.current === undefined ? undefined : state.byId[state.current]?.cwd))
      const { phase, skills, roots, complete, error, reload, patchSkill } = useInventory(cwd, sessionId)
      const [query, setQuery] = useState('')
      const [groupFilter, setGroupFilter] = useState(null)
      const [notice, setNotice] = useState('')
      const [copied, setCopied] = useState('')

      const copy = useCallback(
        async (key, text) => {
          const ok = await copyText(text)
          if (!ok) {
            setNotice(t('copyFailed'))
            return
          }
          setCopied(key)
          window.setTimeout(() => setCopied((value) => (value === key ? '' : value)), 1600)
        },
        [t],
      )

      const reveal = useCallback(
        async (skill) => {
          setNotice('')
          try {
            const response = await fetch('/skills-browser/reveal', {
              method: 'POST',
              headers: { ...REQUEST_HEADERS, 'content-type': 'application/json' },
              body: JSON.stringify({ name: skill.name, path: skill.path, cwd, sessionId }),
            })
            const body = await response.json().catch(() => ({}))
            if (!response.ok || body.ok !== true) throw new Error(body?.error || `HTTP ${response.status}`)
          } catch (failure) {
            setNotice(t('revealFailed', { message: messageOf(failure) }))
          }
        },
        [cwd, sessionId, t],
      )

      const filtered = useMemo(() => {
        const inGroup = groupFilter === null ? skills : skills.filter((skill) => groupOf(skill) === groupFilter)
        const needle = query.trim().toLowerCase()
        if (needle.length === 0) return inGroup
        return inGroup.filter((skill) =>
          [skill.name, skill.description, skill.whenToUse, skill.path, skill.directory, skill.source, skill.provider].some(
            (value) => typeof value === 'string' && value.toLowerCase().includes(needle),
          ),
        )
      }, [skills, query, groupFilter])

      const groups = useMemo(() => {
        const buckets = new Map()
        for (const skill of filtered) {
          const group = groupOf(skill)
          if (!buckets.has(group)) buckets.set(group, [])
          buckets.get(group).push(skill)
        }
        return GROUP_ORDER.filter((group) => buckets.has(group)).map((group) => ({ group, items: buckets.get(group) }))
      }, [filtered])

      const counts = useMemo(() => {
        const value = {}
        for (const skill of skills) {
          const group = groupOf(skill)
          value[group] = (value[group] ?? 0) + 1
        }
        return value
      }, [skills])

      useEffect(() => {
        if (groupFilter !== null && !skills.some((skill) => groupOf(skill) === groupFilter)) setGroupFilter(null)
      }, [skills, groupFilter])

      const body = []
      if (notice.length > 0) {
        body.push(
          h(
            'div',
            { className: 'dskb-note dskb-note-bad dskb-alert', role: 'alert', key: 'notice' },
            h('span', null, notice),
            h('button', { type: 'button', className: 'dskb-link', onClick: () => setNotice('') }, t('dismiss')),
          ),
        )
      }
      if (phase === 'loading') {
        body.push(
          h(
            'div',
            { className: 'dskb-skeleton', key: 'skeleton', 'aria-busy': 'true' },
            h('span', { className: 'dskb-detail-hint' }, t('loading')),
            h('div', { className: 'dskb-skel' }),
            h('div', { className: 'dskb-skel' }),
            h('div', { className: 'dskb-skel' }),
          ),
        )
      } else if (phase === 'error') {
        body.push(
          h(
            'div',
            { className: 'dskb-note dskb-note-bad dskb-alert', role: 'alert', key: 'error' },
            h('span', null, `${t('readError')} ${error}`),
            h('button', { type: 'button', className: 'dskb-link', onClick: reload }, t('retry')),
          ),
        )
      } else if (phase === 'unavailable') {
        body.push(
          h(
            'div',
            { className: 'dskb-note', key: 'unavailable' },
            h('div', null, t('unavailable')),
            h('p', { className: 'dskb-detail-hint', style: { marginTop: '4px' } }, t('unavailableHint')),
          ),
        )
      } else {
        body.push(
          h(
            'div',
            { className: 'dskb-filters', key: 'filters', role: 'group', 'aria-label': t('filterLabel') },
            h(FilterChip, {
              active: groupFilter === null,
              label: t('allSkills'),
              count: skills.length,
              onClick: () => setGroupFilter(null),
            }),
            ...GROUP_ORDER.filter((group) => counts[group] !== undefined).map((group) =>
              h(FilterChip, {
                key: group,
                active: groupFilter === group,
                label: t(GROUP_LABEL_KEY[group]),
                count: counts[group],
                onClick: () => setGroupFilter((current) => (current === group ? null : group)),
              }),
            ),
          ),
        )
        if (skills.length === 0) {
          body.push(
            h(
              'div',
              { className: 'dskb-empty', key: 'empty' },
              h('p', { className: 'dskb-empty-title' }, t('empty')),
              h('p', { className: 'dskb-empty-hint' }, t('emptyHint')),
            ),
          )
        } else if (groups.length === 0) {
          body.push(
            h(
              'p',
              { className: 'dskb-detail-hint', key: 'nomatch' },
              t('noMatch'),
              groupFilter !== null || query.length > 0
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'dskb-link',
                      onClick: () => {
                        setGroupFilter(null)
                        setQuery('')
                      },
                    },
                    t('clearFilters'),
                  )
                : null,
            ),
          )
        } else {
          for (const group of groups) {
            body.push(
              h(
                'section',
                { className: 'dskb-group', key: group.group, 'aria-label': t(GROUP_LABEL_KEY[group.group]) },
                h(
                  'div',
                  { className: 'dskb-group-head' },
                  h('h2', { className: 'dskb-group-title' }, t(GROUP_LABEL_KEY[group.group])),
                  h('span', { className: 'dskb-group-count' }, countLabel(t, group.items.length)),
                ),
                group.items.some((skill) => skill.availableHere === false)
                  ? h(
                      'p',
                      { className: 'dskb-group-note' },
                      t(group.group === 'creator' ? 'creatorHint' : 'presetHint'),
                    )
                  : null,
                ...group.items.map((skill) =>
                  h(SkillCard, { key: skill.name, skill, cwd, sessionId, t, copied, onCopy: copy, onReveal: reveal, onSaved: patchSkill }),
                ),
              ),
            )
          }
        }
        if (!complete) body.push(h('p', { className: 'dskb-detail-hint', key: 'incomplete' }, t('incomplete')))
        if (roots.length > 0) {
          body.push(
            h(
              'details',
              { className: 'dskb-roots', key: 'roots' },
              h('summary', null, t('rootsTitle')),
              h('p', { className: 'dskb-roots-hint' }, t('rootsHint')),
              h(
                'ul',
                null,
                ...roots.map((root) => {
                  const rootKey = `root:${root.path}`
                  return h(
                    'li',
                    { key: root.path },
                    h('span', { className: 'dskb-root-label' }, t(GROUP_LABEL_KEY[root.group] ?? 'groupOther')),
                    h('code', { className: 'dskb-path' }, root.displayPath || root.path),
                    h('span', { className: 'dskb-root-meta' }, root.exists ? countLabel(t, root.skillCount) : t('rootMissing')),
                    root.exists
                      ? h(
                          'button',
                          { type: 'button', className: `dskb-link${copied === rootKey ? ' copied' : ''}`, onClick: () => copy(rootKey, root.path) },
                          copied === rootKey ? t('copied') : t('copyPath'),
                        )
                      : null,
                  )
                }),
              ),
            ),
          )
        }
      }

      return h(
        'section',
        { className: 'dskb-page', 'data-skills-panel': true, 'aria-labelledby': titleId },
        h('style', null, STYLES),
        h(
          'div',
          { className: 'dskb-inner' },
          h(
            'header',
            { className: 'dskb-head' },
            h(
              'div',
              { className: 'dskb-heading' },
              h('h1', { className: 'dskb-title', id: titleId }, t('title')),
              h('p', { className: 'dskb-intro' }, t('intro')),
            ),
            h(
              'div',
              { className: 'dskb-tools' },
              h(
                'label',
                { className: 'dskb-search' },
                h(IconSearch, { size: 15 }),
                h('input', {
                  type: 'search',
                  value: query,
                  placeholder: t('searchPlaceholder'),
                  'aria-label': t('search'),
                  onChange: (event) => setQuery(event.target.value),
                  onKeyDown: (event) => {
                    if (event.key === 'Escape') setQuery('')
                  },
                }),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dskb-btn',
                  onClick: reload,
                  disabled: phase === 'loading' || phase === 'refreshing',
                  title: t('refresh'),
                },
                h(IconRefresh, { size: 15 }),
                h('span', null, phase === 'refreshing' ? t('refreshing') : t('refresh')),
              ),
            ),
          ),
          ...body,
          h('p', { className: 'dskb-tip' }, t('tip')),
        ),
      )
    }

    /** The sidebar glyph; the row supplies the size and inherits the active color. */
    function SkillsIcon({ size }) {
      return h(IconBook, { size: size ?? 18 })
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'b-dsh-skills-browser: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('main', () =>
          ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, SkillsPanel),
        )
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            { name: 'sidebar.panellist', id: PANEL_ID, order: 10, label: () => t('panel'), locale: NS },
            SkillsIcon,
          ),
        )
      },
    }
  },
})

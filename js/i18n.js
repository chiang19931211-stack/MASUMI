/* ===== 多語系翻譯與匯率換算模組（中文 / 日本語 JPY / English USD） ===== */
window.SITE_I18N = (() => {
  const RATES = {
    zh: { code: 'TWD', rate: 1 },
    ja: { code: 'JPY', rate: 4.8 },      // 基準匯率：1 TWD ≈ 4.8 JPY
    en: { code: 'USD', rate: 1 / 32 },   // 基準匯率：1 TWD ≈ 1/32 USD (32 TWD = 1 USD)
  };

  function fmtAmount(twd, lang) {
    const n = Number(String(twd).replace(/,/g, ''));
    if (!Number.isFinite(n) || n <= 0) return String(twd);
    if (lang === 'ja') {
      const step = n < 200 ? 50 : 100;
      const v = Math.max(step, Math.round((n * RATES.ja.rate) / step) * step);
      return v.toLocaleString('en-US');
    }
    if (lang === 'en') {
      const v = Math.max(1, Math.round(n * RATES.en.rate));
      return v.toLocaleString('en-US');
    }
    return n.toLocaleString('en-US');
  }

  /* 自動將價目字串（如 "NT$ 1100~2500UP"、"單張NT$1500UP"、"+NTD 500"、"50 至 100 元"）換算成日幣或美金 */
  function convertPrice(str, lang) {
    if (!str || lang === 'zh') return str || '';
    let s = String(str);
    const sym = lang === 'ja' ? '¥' : '$';
    const up = lang === 'ja' ? '〜' : '+';

    if (lang === 'ja') {
      s = s.replace(/單張\s*/g, '1P ');
    } else if (lang === 'en') {
      s = s.replace(/單張\s*/g, 'Per page ');
    }

    // 範圍價：NT$ 1100~2500UP / NTD 500～1500 UP / ＋NTD 100～1,000 UP
    s = s.replace(/(?:[+＋]\s*)?(?:NT\$|NTD)\s*([\d,]+)\s*[~～\-]\s*([\d,]+)\s*(UP)?/gi, (m, a, b, u) => {
      const plus = /^[+＋]/.test(m.trim()) ? '+' : '';
      return `${plus}${sym}${fmtAmount(a, lang)}~${sym}${fmtAmount(b, lang)}${u ? up : ''}`;
    });
    // 單一價：NT$ 500UP / ＋NTD 500 / NTD 1600 UP
    s = s.replace(/(?:[+＋]\s*)?(?:NT\$|NTD)\s*([\d,]+)\s*(UP)?/gi, (m, a, u) => {
      const plus = /^[+＋]/.test(m.trim()) ? '+' : '';
      return `${plus}${sym}${fmtAmount(a, lang)}${u ? up : ''}`;
    });
    // 無貨幣前綴但帶 UP（例如「1800UP」「1500 UP」）
    s = s.replace(/\b([\d,]{3,})\s*UP\b/gi, (_, a) => `${sym}${fmtAmount(a, lang)}${up}`);
    return s;
  }

  const UI = {
    zh: {
      pageTitle: 'Commission',
      menuNotices: '委託注意事項',
      menuProcess: '流程與付款方式',
      menuQueue: '委託排單進度',
      commZh: '委託項目',
      commEn: 'COMMISSIONS',
      scrollDown: 'COMMISSIONS ↓',
      scrollTop: '↑ BACK TO TOP',
      roleFallback: '',
      statusMap: { open: '委託開放中', waitlist: '排單中', closed: '暫停接單' },
      drawer: {
        notices: { tag: 'NOTICE', title: '委託注意事項', empty: '尚未填寫委託注意事項' },
        process: { tag: 'PROCESS', title: '流程與付款方式', empty: '請至後台「流程與付款方式」填寫內容' },
        queue: { tag: 'QUEUE', title: '委託排單進度', empty: '目前尚無排單紀錄。' },
      },
      queueCols: ['順序', '委託人', '進度', '付款狀態'],
      qStatus: { '未開始': '未開始', '進行中': '進行中', '完成': '完成' },
      qStage: { '草圖': '草圖', '線稿+底色': '線稿+底色', '上色': '上色', '完稿': '完稿', '交稿': '交稿' },
      qPay: { '未付': '未付', '已付訂': '已付訂', '全額': '全額', '已結清': '已結清' },
      modalNote: '',
      copied: (name, val) => `已複製 ${name}：${val}`,
      mailSubj: '【委託詢問】',
    },
    ja: {
      pageTitle: 'ご依頼案内 | Commission',
      menuNotices: 'ご依頼の注意事項',
      menuProcess: 'ご依頼の流れ・お支払い',
      menuQueue: '制作スケジュール',
      commZh: 'ご依頼メニュー',
      commEn: 'COMMISSIONS',
      scrollDown: 'COMMISSIONS ↓',
      scrollTop: '↑ TOP へ戻る',
      role: '本業デザイナーの推し活社畜、副業でお絵描きしてます',
      statusMap: { open: '依頼受付中', waitlist: '順番待ち受付中', closed: '受付停止中' },
      drawer: {
        notices: { tag: 'NOTICE', title: 'ご依頼の注意事項', empty: '注意事項はまだ登録されていません' },
        process: { tag: 'PROCESS', title: 'ご依頼の流れ・お支払い', empty: 'まだ内容が登録されていません' },
        queue: { tag: 'QUEUE', title: '制作スケジュール', empty: '現在制作中のご依頼はありません。' },
      },
      queueCols: ['順番', 'ご依頼主', '進行状況', 'お支払い'],
      qStatus: { '未開始': '未着手', '進行中': '制作中', '完成': '完了' },
      qStage: { '草圖': 'ラフ', '線稿+底色': '線画・下塗り', '上色': '着彩', '完稿': '仕上げ', '交稿': '納品済' },
      qPay: { '未付': '未払い', '已付訂': '手付金済', '全額': '全額済', '已結清': '精算済' },
      modalNote: '※ 日本円表記は基準レート（1 TWD ≒ 4.8円）による参考価格です。',
      copied: (name, val) => `${name} をコピーしました：${val}`,
      mailSubj: '【イラストご依頼のお問い合わせ】',
    },
    en: {
      pageTitle: 'Commission Info',
      menuNotices: 'Terms & Notices',
      menuProcess: 'Process & Payment',
      menuQueue: 'Commission Queue',
      commZh: 'COMMISSION MENU',
      commEn: 'COMMISSIONS',
      scrollDown: 'COMMISSIONS ↓',
      scrollTop: '↑ BACK TO TOP',
      role: 'Designer by day, fandom-obsessed illustrator by night',
      statusMap: { open: 'Commissions Open', waitlist: 'Waitlist Open', closed: 'Commissions Closed' },
      drawer: {
        notices: { tag: 'NOTICE', title: 'Terms & Notices', empty: 'No notices added yet.' },
        process: { tag: 'PROCESS', title: 'Process & Payment', empty: 'No process details added yet.' },
        queue: { tag: 'QUEUE', title: 'Commission Queue', empty: 'No active commissions in queue.' },
      },
      queueCols: ['No.', 'Client', 'Progress', 'Payment'],
      qStatus: { '未開始': 'Not Started', '進行中': 'In Progress', '完成': 'Completed' },
      qStage: { '草圖': 'Sketch', '線稿+底色': 'Lineart + Base', '上色': 'Coloring', '完稿': 'Finishing', '交稿': 'Delivered' },
      qPay: { '未付': 'Unpaid', '已付訂': 'Deposit Paid', '全額': 'Paid in Full', '已結清': 'Settled' },
      modalNote: '※ USD prices are estimates based on a baseline rate (32 TWD ≈ $1 USD).',
      copied: (name, val) => `Copied ${name}: ${val}`,
      mailSubj: '[Commission Inquiry]',
    },
  };

  /* 全文翻譯（注意事項、流程與付款方式） */
  const NOTICES_TR = {
    ja: [
      '[red]**以下の場合、ご依頼をお断りすることがあります：**[/red]\n[red]・当方の技量では対応が難しいと判断した場合\n・資料が不十分な場合（不鮮明な画像、キャラクター情報の不足など）\n・打ち合わせで認識のすり合わせが難しい場合[/red]',
      '❌ お受けできない内容：\n獣人・ケモノ系（苦手なため、差別ではありません）、児童ポルノ、マナーのない方\n\n⭕ お受けできる内容：\n夢絵、AIキャラクター、VTuber（商用利用の場合は別途お見積りとなります。事前にご相談ください）',
      '---------------------------------------------------------------------\n\n**[red]すべて非商用（個人観賞用）のご依頼です。商用利用は別途ご相談ください。[/red]**\n\n[red]**グッズ制作や著作権譲渡（買い取り）は別途料金となります。お気軽にお問い合わせください。**[/red]\n完成品はポートフォリオ公開の可否を必ず確認し、ご依頼主様のプライバシーを尊重いたします。\n\n**[slate]スケジュール・納期[/slate]**\n**[red]ご依頼確定後、3週間〜1〜2ヶ月ほどお時間をいただきます（順番待ち状況により変動）。[/red]**\n本業と並行して制作しているため、お待ちいただける方のみご依頼ください。\nご依頼確定後に進捗表を作成し、納品目安をご案内します。納期指定がある場合は事前にお知らせください（特急料金：+30%〜80%）。\n**[red]順番に制作を進めますが、リピーター様を優先する場合があり、作業内容の複雑さにより前後することがあります。[/red]**\n\n**[slate]リテイク（修正）規定[/slate]**\n**[red]ラフ段階での修正回数は無制限です。[/red]** 線画・着彩完了時にも確認のご連絡をいたします。\n清書後の無料修正は **[red]2[/red]** 回まで、**[red]3回目以降は1回につき ¥250〜¥500（修正量により変動）[/red]** を頂戴します。\n大幅な描き直しは **[red]¥2,400〜[/red]** となり、追加料金が発生する場合は必ず事前にご案内します。\n\n**[slate]連絡手段・納品方法[/slate]**\n**[red]打ち合わせ・進捗確認は Discord または Threads のDMのみ対応しております。[/red]**\n完成データはメールにてお送りします（高解像度版＋透かし入り版の2種）。\n\n※ 日本円表記は基準レート（1 TWD ≒ 4.8円）による参考価格です。',
    ],
    en: [
      '[red]**I reserve the right to decline a commission in the following cases:**[/red]\n[red]• The request is outside my current skill range\n• Incomplete references (blurry images, missing character details, etc.)\n• Unable to reach a clear agreement during discussion[/red]',
      '❌ Will NOT draw:\nFurry / Anthro (not out of dislike, just not confident drawing it), NSFW involving minors, rude clients\n\n⭕ WILL draw:\nSelf-ship / Yume, AI characters, VTubers (commercial use requires separate pricing—please mention in advance)',
      '---------------------------------------------------------------------\n\n**[red]All listed prices are for personal, non-commercial use. Please inquire separately for commercial work.[/red]**\n\n[red]**Merchandise production or full rights buyout incurs additional fees—feel free to ask.[/red]**\nI will always ask before posting finished artwork publicly and fully respect your privacy.\n\n**[slate]Queue & Turnaround[/slate]**\n**[red]Estimated wait time is 3 weeks to 1–2 months depending on the current queue.[/red]**\nAs I also work a full-time day job, please only commission if you are comfortable with the wait.\nOnce confirmed, your slot will be tracked in the queue with an estimated delivery window. Please let me know in advance if you have a strict deadline (rush fee: +30%–80%).\n**[red]Work proceeds in queue order with returning clients prioritized; actual order may vary slightly by complexity.[/red]**\n\n**[slate]Revision Policy[/slate]**\n**[red]Unlimited revisions during the sketch stage.[/red]** Progress checks are also provided after lineart and base coloring.\nUp to **[red]2[/red]** free minor revisions after finalization; **[red]$2–$3 per additional revision from the 3rd onward.[/red]**\nMajor redraws start at **[red]$16+[/red]** (always confirmed with you before any fee is added).\n\n**[slate]Communication & Delivery[/slate]**\n**[red]WIP checks are handled via Discord or Threads DM only.[/red]**\nFinal files are delivered via email (includes full-resolution artwork and a watermarked version).\n\n※ USD prices are estimates based on a baseline rate (32 TWD ≈ $1 USD).',
    ],
  };

  const PROCESS_TR = {
    ja: [
      '**[slate]メニューのお問い合わせ ＞ 資料提出・お見積り ＞ ご依頼確定・詳細相談（手付金お支払い）＞ ラフ確認 ＞ 修正 ＞ ラフ決定 ＞ 清書・着彩 ＞ 完成確認・修正 ＞ 残金お支払い ＞ 納品完了[/slate]**\n\n**[red]キャラクター画像や外見の特徴など、詳しい資料をご提出ください。Googleドキュメント等でまとめていただけると助かります（重要）[/red]**\n\nご希望の構図があれば参考画像をお送りください。画像がない場合は文章での説明や簡単な棒人間ラフでも大歓迎です！\n\n**[slate]お支払い・規約[/slate]**\n\n**[red]ご依頼確定後に手付金として50%をお支払いいただき、納品後3日以内に残金をお支払いください。[/red]**\n**[red]お支払い方法は現在銀行振込のみ対応しております（海外からの送金方法は事前にご相談ください）。[/red]**\nご依頼前にご予算をご確認のうえお申し込みください。ご事情がある場合は事前にご相談いただければ調整可能です。値下げ交渉や事後の晒し行為はお断りいたします。納品物に気になる点がある場合は受取時に直接お知らせください。',
    ],
    en: [
      '**[slate]Inquiry > Send References for Quote > Confirmation & Details (Deposit) > Sketch Check > Revisions > Finalize Sketch > Rendering > Final Check > Balance Payment > Delivery[/slate]**\n\n**[red]Please provide complete references (character images, appearance notes, outfits, etc.). A Google Doc or neatly organized sheet is highly appreciated! (Important)[/red]**\n\nFeel free to share pose/composition references—text descriptions or even stick-figure doodles are totally fine too!\n\n**[slate]Payment & Rules[/slate]**\n\n**[red]A 50% deposit is required upon confirmation, with the remaining 50% due within 3 days of delivery.[/red]**\n**[red]Currently accepting bank transfer (international clients please inquire about payment options before ordering).[/red]**\nPlease evaluate your budget before commissioning; if you have special circumstances, feel free to communicate upfront. No haggling or public callouts—if you have any concerns upon receiving your artwork, please let me know directly right away.',
    ],
  };

  /* 委託項目翻譯（依 id 或中文標題對應，價格會自動依 data.json 基準匯率換算） */
  const COMM_TR = {
    '黑白插圖': {
      ja: {
        title: 'モノクロイラスト',
        en: 'MONOCHROME ILLUST',
        desc: '⚠️ キャラクターの複雑さや小物により料金が変動します\n\n1人・バストアップ〜半身　¥5,300〜\n2人・バストアップ〜半身　¥7,200〜\n1人・全身　¥8,200〜\n2人・全身　¥10,100〜\n\n人数追加（半身／1人）　+¥1,000\n人数追加（全身／1人）　+¥1,900\n\n背景・小物　+¥500〜¥4,800〜\n⚠️ 背景は基本単色となります（色指定可／なし可）\n\n⚠️ 複雑な構図・絡み指定　+¥1,400〜¥2,400',
        details: ['納期は順番待ち状況により変動します', '目安：約2〜3週間'],
      },
      en: {
        title: 'B&W Illustration',
        en: 'MONOCHROME ILLUST',
        desc: '⚠️ Final quote varies by character complexity & accessories\n\n1 Character Half-Body　$34+\n2 Characters Half-Body　$47+\n1 Character Full-Body　$53+\n2 Characters Full-Body　$66+\n\nExtra Character (Half-Body)　+$6 / person\nExtra Character (Full-Body)　+$13 / person\n\nBackground / Props　+$3~$31+\n⚠️ Default background is a solid color (color choice or transparent)\n\n⚠️ Complex interaction / custom pose　+$9~$16',
        details: ['Turnaround depends on current queue', 'Approx. 2–3 weeks'],
      },
    },
    '黑白漫畫': {
      ja: {
        title: 'モノクロ漫画',
        en: 'B&W MANGA',
        desc: '**[red]ページ単価制（作画コスト・密度により追加料金あり）[/red]**\n1ページ ¥7,200〜\n**[red]ストーリーのプロット・台本は事前にご用意ください[/red]**\n文章のみでも簡単なネームでもOKです（内容が分かれば大丈夫です）',
        details: ['納期は順番待ち状況により変動します', '目安：1ヶ月以上（お時間に余裕のある方のみ）'],
      },
      en: {
        title: 'B&W Manga',
        en: 'B&W MANGA',
        desc: '**[red]Priced per page (additional fees for complex panels/details)[/red]**\n$47+ per page\n**[red]Please prepare your story script or outline in advance[/red]**\nText scripts or rough storyboards are both welcome (as long as it is clear to follow).',
        details: ['Turnaround depends on current queue', 'Approx. 1 month+ (please allow extra time)'],
      },
    },
    '簡易上色': {
      ja: {
        title: '簡易着彩',
        en: 'FLAT / SIMPLE COLOR',
        desc: '⚠️ 下塗り＋簡単なグラデーション仕上げとなります（厚塗り・複雑な光影や質感描写は含みません）。\n⚠️ 線画を活かした仕上がりです。キャラクターの複雑さ・小物・配色数により料金が変動します。\n1人・半身　¥6,700〜\n2人・半身　¥8,200〜\n1人・全身　¥7,700〜\n2人・全身　¥10,600〜\n人数追加：\n半身／1人　+¥1,400\n全身／1人　+¥2,900\n背景・小物：\n+¥2,400〜¥7,200〜',
        details: ['納期は順番待ち状況により変動します', '目安：約2〜3週間'],
      },
      en: {
        title: 'Simple Color',
        en: 'FLAT / SIMPLE COLOR',
        desc: '⚠️ Flat coloring + light gradients only (does not include full rendering, painterly shading, or complex textures).\n⚠️ Lineart-focused finish; quote varies by complexity, props, and color count.\n1 Character Half-Body　$44+\n2 Characters Half-Body　$53+\n1 Character Full-Body　$50+\n2 Characters Full-Body　$69+\nExtra Character:\nHalf-Body　+$9 / person\nFull-Body　+$19 / person\nBackground / Props:\n+$16~$47+',
        details: ['Turnaround depends on current queue', 'Approx. 2–3 weeks'],
      },
    },
    '彩稿': {
      ja: {
        title: 'フルカラーイラスト',
        en: 'FULL COLOR ILLUST',
        desc: '⚠️ キャラクターの複雑さや小物により料金が変動します\n\n1人・半身　¥7,700〜\n2人・半身　¥10,600〜\n\n1人・全身　¥8,600〜\n2人・全身　¥14,400〜\n\n背景込み一枚絵　¥17,300〜\n\n人数追加（半身／1人）　+¥3,400\n人数追加（全身／1人）　+¥4,800\n背景・小物　+¥2,400〜¥9,600〜',
        details: ['納期は順番待ち状況により変動します', '目安：約3〜4週間（〜1ヶ月）'],
      },
      en: {
        title: 'Full Color',
        en: 'FULL COLOR ILLUST',
        desc: '⚠️ Final quote varies by character complexity & accessories\n\n1 Character Half-Body　$50+\n2 Characters Half-Body　$69+\n\n1 Character Full-Body　$56+\n2 Characters Full-Body　$94+\n\nFull-Page Illustration　$113+\n\nExtra Character (Half-Body)　+$22 / person\nExtra Character (Full-Body)　+$31 / person\nBackground / Props　+$16~$63+',
        details: ['Turnaround depends on current queue', 'Approx. 3–4 weeks or 1 month'],
      },
    },
    'Q版': {
      ja: {
        title: 'デフォルメ（ちびキャラ）',
        en: 'CHIBI',
        desc: 'モノクロ\n1人 ¥1,900\n2人 ¥2,600\n\nフルカラー\n1人 ¥2,900\n2人 ¥3,800\n\n背景・小物 +¥500〜\n1人追加 +¥700\n⚠️ アクリルスタンド・キーホルダー等のグッズ印刷データ（カットライン・白版）が必要な場合は事前にお知らせください（+¥1,000）\n⚠️ 買い取り（著作権譲渡）は別途料金となります',
        details: ['納期は順番待ち状況により変動します', '目安：約2〜3週間'],
      },
      en: {
        title: 'Chibi',
        en: 'CHIBI',
        desc: 'Monochrome\n1 Character $13\n2 Characters $17\n\nFull Color\n1 Character $19\n2 Characters $25\n\nBackground / Props +$3+\nExtra Character +$5 / person\n⚠️ Please notify in advance if print-ready acrylic standee / charm files (cutline & white ink layer) are needed (+$6)\n⚠️ Full buyout requires an additional fee',
        details: ['Turnaround depends on current queue', 'Approx. 2–3 weeks'],
      },
    },
    '全身立繪': {
      ja: {
        title: '全身立ち絵',
        en: 'FULL-BODY CHARACTER',
        desc: '1人・全身 ¥8,600〜\n2人・全身 ¥14,400〜\n衣装の複雑さにより追加料金あり\n白背景＋背景透過PNGの両方を納品いたします\nデザインレイアウト追加　+¥2,400',
        details: ['納期は順番待ち状況により変動します', '目安：約3〜4週間（〜1ヶ月）'],
      },
      en: {
        title: 'Full-Body Standing',
        en: 'FULL-BODY CHARACTER',
        desc: '1 Character Full-Body $56+\n2 Characters Full-Body $94+\nAdditional fee applies for intricate outfits\nIncludes both white background & transparent PNG versions\nGraphic layout / sheet design　+$16',
        details: ['Turnaround depends on current queue', 'Approx. 3–4 weeks or 1 month'],
      },
    },
    '娃稿': {
      ja: {
        title: 'ぬいぐるみデザイン稿',
        en: 'PLUSH DOLL DESIGN',
        desc: 'サイズ不問\n¥2,400〜\n**[red]グループ発注・頒布用（私生／開団） ¥3,800〜[/red]**\n\n刺繍データ追加 +¥500〜\n前髪・ヘアパーツ分割 +¥1,000',
        details: ['納期は順番待ち状況により変動します', '目安：約1〜2週間'],
      },
      en: {
        title: 'Plush Doll Sheet',
        en: 'PLUSH DOLL DESIGN',
        desc: 'Any plush body size\n$16+\n**[red]Group order / batch production $25+[/red]**\n\nEmbroidery detail +$3+\nSeparated hair layers +$6',
        details: ['Turnaround depends on current queue', 'Approx. 1–2 weeks'],
      },
    },
  };

  function getComm(c, lang) {
    if (lang === 'zh') return c;
    const hit = COMM_TR[(c.title || '').trim()]?.[lang];
    return {
      ...c,
      title: hit?.title || c.title,
      en: hit?.en || c.en,
      price: convertPrice(c.price, lang),
      desc: hit?.desc || convertPrice(c.desc, lang),
      details: hit?.details || c.details,
    };
  }

  function getNotices(raw, lang) {
    if (lang === 'zh') return raw || [];
    return NOTICES_TR[lang] || raw || [];
  }

  function getProcess(raw, lang) {
    if (lang === 'zh') return raw || [];
    return PROCESS_TR[lang] || raw || [];
  }

  function getUI(lang) {
    return UI[lang] || UI.zh;
  }

  return { UI, getUI, getComm, getNotices, getProcess, convertPrice };
})();

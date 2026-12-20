import { deepFreeze } from '../core/engine.mjs';

// Fictional biographies, followed by observations from balanced-v2 and tactical advice.
// Keys are policy IDs, independent of rank or sprite position.
export const profiles = deepFreeze({
  'candidate-251': {
    ja: ["銀行の融資担当。閉店後は静かな席で推理小説を読む。結末を当てても顔に出さない。","大きな札を好み、相手が拾った札の周辺は切り渋る。普段はジンまで待つ。総当たりでも４局に１局以上をジンで仕留めた。","沈黙は不調の印とは限らない。自分の残りが少ないうちに先にノックを。"],
    en: ["A loan officer who reads mysteries here after hours. Never gives away the ending.","Likes high cards and avoids feeding known pickups. Waits for gin and makes it in over a quarter of all rounds.","Silence may mean a nearly perfect hand. Knock early with low deadwood."]
  },
  'candidate-205': {
    ja: ["町の写真館の店主。集合写真で全員が笑うまで、何度でも撮り直す。","同じ数字を集め、山札の空振りを嫌う。開幕の札を半分以上拾う一方、ノックはジンになるまで辛抱強く待つ。","最初に拾った数字を覚えておこう。別のマークでも同じ数字なら要注意。"],
    en: ["A portrait photographer who keeps shooting until everyone smiles.","Collects sets and dislikes misses from stock. Takes most opening upcards, then waits for gin.","Remember that first pickup. The same rank in another suit can be just as useful."]
  },
  'candidate-028': {
    ja: ["バーの常連で、昼は香水の調香師。注文は一言。好みが合えば次も必ず指名する。","同じ数字に目がなく、ノックできても手を止めない。参加した局のうちジンを決めた割合は32人で最高。","ノックで小さく勝てそうなら決断を。ジンを許すとレイオフの機会もない。"],
    en: ["A perfumer with a standing order at the bar. Find her taste and she’ll ask for you again.","Loves sets and often plays on despite a legal knock. The highest share of rounds won by gin in the club.","Take a small win while you can. Gin gives you no layoff."]
  },
  'candidate-254': {
    ja: ["名画座の映写技師。客がひとりでも最後の字幕まで灯りを落としておく。","公開された札を全部覚え、振れ幅の大きな山札にも手を伸ばす。開幕は８割近くパス。ジンを待って逆転をほとんど許さない。","パスされても手が遠いとは限らない。山札が減り切る前に決着を。"],
    en: ["A projectionist who keeps the lights down through the credits, even for an audience of one.","Tracks every public card and likes a volatile stock. Passes nearly four openings in five and is rarely undercut.","An opening pass tells you little. Try to finish before the stock runs down."]
  },
  'candidate-252': {
    ja: ["始発列車の運転士。懐中時計を毎朝合わせ、休日にも同じ時刻に目が覚める。","高い数字の順子を育てるのが好き。開幕は７割以上を見送り、ジンを決めた局は全体の約28％。","高い札を拾われたら隣の数字を警戒。絵札を抱えたまま長居しない。"],
    en: ["Drives the first train. Sets a pocket watch every dawn, even on days off.","Likes high runs. Passes over seven openings in ten and makes gin in about 28% of rounds.","Watch the neighbors of any high pickup. Shed spare face cards early."]
  },
  'candidate-159': {
    ja: ["夕刊の駆け出し記者。スクープの匂いを嗅ぐと食事も忘れ、編集長に叱られる。","過去の札を数えず、小さい数字の刻子を追う。捨て札をよく拾い、ノックできてもジンを追い続ける。","小さい札が続けて見えたら同じ数字を渡さず、拾われたくない札を後回しに。"],
    en: ["A rookie reporter who misses meals chasing a scoop, much to the editor’s dismay.","No counting. Likes low sets, readily takes discards and usually holds out for gin.","Avoid offering a second low card of a rank he has picked up."]
  },
  'candidate-137': {
    ja: ["中古レコード店の店番。気に入った曲は、針を落とす前に客の顔を見て選ぶ。","山札のばらつきを嫌い、見えている札で順子をつなぐ。捨て札を取れる機会の４割以上で拾うが、決着は急がない。","拾った札と同じマークの連番を止めよう。待っている間にこちらが先に降りる手もある。"],
    en: ["Runs a record shop. Reads a customer’s face before choosing a track.","Prefers certainty and connected cards. Takes over 40% of available discards but rarely rushes a knock.","Hold back neighbors in the same suit and look for an early finish."]
  },
  'candidate-131': {
    ja: ["元楽団指揮者。引退後も無意識に指で拍子を取り、向かいの人までつられてしまう。","刻子にはこだわらず、相手に渡す札には神経を使う。最初の札は７割以上取るのに、ノック率は１割に届かない。","開幕から札を拾われても慌てずに。相手の捨て札を当てにしすぎないこと。"],
    en: ["A retired conductor. Even the player opposite starts keeping time with his fingers.","Wary of feeding rivals, with little fondness for sets. Takes over 70% of openings but knocks at under 10% of chances.","An early pickup is normal. Don’t count on him to feed your meld."]
  },
  'candidate-141': {
    ja: ["コーラス出身の歌手。隣から鼻歌が聞こえると、つい下のパートを歌ってしまう。","カウンティングは使わず、同じマークの連なりを愛する。ジンを決める一方、捨てた札の３割以上を相手に拾われた。","捨て札から組める手も多い。こちらの並びを完成させる一枚を見逃さずに。"],
    en: ["A former backing singer who adds harmony to any tune she overhears.","No counting. Loves runs and often makes gin, but opponents take over 30% of her discards.","Watch the pile for the missing link in your own run."]
  },
  'candidate-163': {
    ja: ["公文書館の司書。小さな付箋を色別に使い分け、貸した本のページの折り目まで覚えている。","刻子より順子に寄せ、捨て札はなかなか拾わない。ノックできる機会に実行した割合は32人で最も低い。","珍しく拾った札は要注目。待つ時間が長いので、早めの小さなノックも試したい。"],
    en: ["An archivist who color-codes notes and remembers folded corners in borrowed books.","Favors runs over sets. Rarely takes the pile and has the lowest knock rate per opportunity in the club.","Notice unusual pickups. A modest early knock can beat a long wait."]
  },
  'candidate-214': {
    ja: ["路地裏のバーの店主。閉店後に一局付き合うのが日課。最後の客を追い出すのは苦手。","順子より刻子。覚えている公開の動きは直近２件。ノックを急がず、４局に１局ほどをジンで取る。","同じ数字を重ねて渡さない。長引きそうなら高い孤立牌を先に整理しよう。"],
    en: ["Owns the bar in the alley. Always has time for one last hand, rarely the heart to close.","Prefers sets and remembers just two public moves. Often waits, making gin in roughly one round in four.","Don’t feed matching ranks. Shed isolated high cards before a long hand."]
  },
  'candidate-242': {
    ja: ["スポーツ用品店の営業。商談も勝負も勢いで決める。勝ちが続くと急におしゃべりになる。","公開札は全部数え、小さい数字を好む。捨て札はあまり拾わず、ノックの機会はほぼ逃さない。約５回に１回は返される。","仕掛けが早い。大きな役を追うより残り点を下げ、アンダーカットを狙いたい。"],
    en: ["A sporting goods salesman who closes deals on instinct. Gets loud on a winning streak.","Counts every public card and likes low ranks. Rarely takes discards, knocks at virtually every chance and is undercut about once in five.","Reduce deadwood quickly. His early knock can be an opening for an undercut."]
  },
  'candidate-181': {
    ja: ["市民陸上クラブのコーチ。秒を測る声は厳しいが、練習後の差し入れは人一倍多い。","大きめの順子を好み、山札のばらつきも歓迎する。開幕は８割以上パス。残り３点ほどに絞るとノックを考える。","手を整える時間はあるが、ジンまで待ってくれるとは限らない。"],
    en: ["A running coach with a stern stopwatch and a generous bag of snacks.","Enjoys high runs and uncertain draws. Passes over 80% of openings and considers an early knock at three deadwood or less.","You have some time to build, but don’t assume she’ll wait for gin."]
  },
  'candidate-095': {
    ja: ["夕刊の編集長。どんな大事件でも見出しを一行で決める。赤鉛筆はいつも三本。","相手の欲しい札を読んで切り分ける。開幕は７割近くパスし、ノックは可能な場面の４回に１回ほど。","欲しい札を見せすぎると続きが来にくい。山札で育つ別の組も残そう。"],
    en: ["An editor who can fit any story into a single headline. Carries three red pencils.","Strongly avoids helping known pickups. Passes nearly 70% of openings and knocks about once in four chances.","Keep a second route open if your first pickup gives away your plan."]
  },
  'candidate-067': {
    ja: ["商店街のパン屋。朝一番の焼き上がりは近所の子どもたちが先に知っている。","過去の札は数えず、今の手に役立つかで決める。早めのノックが多く、ジンを決めるのは全体の約２％。","小さい札を残し、先に叩かれても点差が開かないように。"],
    en: ["The baker whose first batch is announced by the neighborhood kids.","Uses the current hand without counting past cards. Knocks early and makes gin in about 2% of rounds.","Keep low cards so an early knock won’t cost too much."]
  },
  'candidate-045': {
    ja: ["出版社の校正者。メニューの誤字には気づいても、自分の注文をときどき忘れる。","山札の外れ幅を嫌い、最初の札は３回に２回ほど拾う。手を３点付近に整えてからのノックが好み。","何を拾ったか追って、つながる札を止めよう。早めにこちらから仕掛けてもいい。"],
    en: ["A proofreader who spots every typo on the menu, then forgets his order.","Dislikes wide swings from stock. Takes about two openings in three and likes to narrow deadwood to three before knocking.","Track pickups and withhold connecting cards. Consider calling first."]
  },
  'candidate-083': {
    ja: ["児童図書館の司書。読み聞かせの日だけは、館内で一番大きな声を出す。","山札より見えている札に安心する。捨て札を４割以上拾い、ノックも９割以上の機会で実行。自分の捨て札は拾われにくい。","相手の捨て札を待つ間に勝負が終わりがち。孤立した絵札から片付けよう。"],
    en: ["A children’s librarian with the loudest voice in the building on story day.","Prefers certainty. Takes over 40% of available discards and knocks at over 90% of chances, while offering few useful cards.","Waiting for a gift can cost the round. Unload stray face cards."]
  },
  'candidate-142': {
    ja: ["映像編集者。映画を観るときは隣の人の瞬きまで気にする。好きな場面は何度でも巻き戻す。","小さい数字を横に並べ、同じ数字の３枚組を育てる。早いノックは３点が目安。ジンは８局に１局ほど。","小さい数字を一枚拾われたら、同じ数字の二枚目はしばらく保留。"],
    en: ["A film editor who notices even a blink in the next seat. Rewinds favorite scenes for fun.","Favors low sets. Usually looks for three deadwood or less early and makes gin in roughly one round in eight.","After a low pickup, hold back the next card of that rank."]
  },
  'candidate-167': {
    ja: ["商店街の配送ドライバー。裏道に詳しく、荷物より先に笑い声が届く。","大きな数字が好きで、山札の不確実さも楽しむ。開幕パスの割合は32人で最高。ジンで決めるのは約４局に１局。","表の札を見送るのが日常。こちらから渡す高い札の重なりに気をつけよう。"],
    en: ["A delivery driver who knows every shortcut. His laugh arrives before the parcel.","Likes high cards and a risky stock. Passes the most openings in the club and makes gin in about a quarter of rounds.","A pass is normal. Avoid giving him several related high cards."]
  },
  'candidate-200': {
    ja: ["小劇場の奇術師。よく袖をまくるのは、ヒナに仕掛けを見抜かれた名残。","公開札を全て覚え、小さい数字の順子を好む。捨て札をよく使い、ノックの機会はほぼ逃さない。","低い連番を渡し続けると早い。先に手を軽くして返す用意を。"],
    en: ["A stage magician who rolls up his sleeves ever since Hina spotted the trick.","Tracks every public card, likes low runs and readily takes discards. Almost never skips a knock.","Cut off low runs. Get your deadwood down in case he calls."]
  },
  'candidate-189': {
    ja: ["小劇場の案内係。幕が下りると誰より早く拍手する。手品の種を当てるのが趣味。","カウンティングはせず、順子にも刻子にもこだわりが薄い。ノックは可能な場面の１割未満で、じっくりジンを待つ。","時間をかける相手。先に良い形ができたら小さな差でも取りにいこう。"],
    en: ["An usher who starts the applause and loves guessing how a trick works.","No counting and little attachment to either meld shape. Knocks at under 10% of chances, usually waiting for gin.","She takes her time. A narrow win now can beat a big hand later."]
  },
  'candidate-202': {
    ja: ["古い時計の修理職人。仕事場の時計は全部違う時刻だが、待ち合わせには必ず先にいる。","順子に執着せず、小さい札を残す。ノックはほぼ即決。切った札は拾われにくいが、５回に１回以上ノックを返される。","長い順子に欲を出さず、相手の早いノックを返せる点数に。"],
    en: ["Repairs antique clocks. None agree in his workshop, yet he always arrives first.","Prefers low cards over long runs. Knocks almost instantly. Gives away few useful discards but is undercut more than once in five.","Get low enough to answer the quick knock before extending a run."]
  },
  'candidate-234': {
    ja: ["自転車便の配達員。チヨの店に寄るたびお菓子をもらうが、子ども扱いにはご立腹。","大きい数字の刻子を好む。開幕は７割以上パスするが、手が届くとノック率は９割を超える。","絵札のペアを揃えさせないように。先に叩かれる前提で残りを減らそう。"],
    en: ["A bicycle courier who accepts Chiyo’s sweets but objects to being called little.","Likes high sets. Passes over 70% of openings, yet knocks at more than nine chances in ten.","Avoid feeding matching face cards. Expect an early call."]
  },
  'candidate-218': {
    ja: ["海辺に窯を持つ陶芸家。器のわずかな歪みを「手の跡」と呼び、ことのほか大事にする。","公開札を数え切り、大きい数字と順子を好む。相手への危険札には敏感。ノックは８割以上の機会で決める。","拾った札の続きが出てこない場合に備え、待ちを複数残したい。"],
    en: ["A seaside potter who prizes small imperfections as traces of the hand.","Counts all public cards. Likes high runs, guards against feeding rivals and knocks at over 80% of chances.","He may hold the neighbor of a known pickup. Keep several ways to finish."]
  },
  'candidate-188': {
    ja: ["毛糸店の店主。編み物仲間の誕生日と、その人が似合う色を全部覚えている。","すべての公開札を記憶。大きな数字が好きで、捨て札は約４割拾う。自分からのノックはめったに返されない。","長く待つ分、こちらにも拾う機会がある。相手のノックを待つより先に動こう。"],
    en: ["A yarn shop owner who remembers every regular’s birthday and best color.","Tracks all public cards. Likes high ranks, takes about 40% of discards and is seldom undercut.","Watch for useful discards while she waits. Try to call before she does."]
  },
  'candidate-175': {
    ja: ["舞台衣装の仕立て屋。採寸の間は無口だが、音楽がかかると靴先が動く。","順子より刻子を好み、捨て札は２割も拾わない。動き出しは遅く見えても、３点以下なら早めにノックする。","珍しく拾った数字はしばらく切らない。ジンを狙いすぎると先を越される。"],
    en: ["A costume tailor. Silent during fittings, always tapping a toe when music plays.","Prefers sets and takes less than one discard in five. Can call early at three deadwood or less.","Remember rare pickups. She can finish while you’re chasing gin."]
  },
  'candidate-253': {
    ja: ["弁護士。議論になると腕を組む。旧友シオリだけは、その癖を遠慮なく指摘する。","同じ数字を集め、相手に渡す札にも気を遣う。最初の札は７割以上拾い、ノックもほぼ即決する。","手が動き始めるのが早い。初手から大きな孤立牌を整理したい。"],
    en: ["A lawyer who folds her arms when debating. Only Shiori points it out.","Collects sets and guards against feeding known cards. Takes over 70% of opening upcards and nearly always knocks when able.","She starts fast. Deal with high singletons from the first turn."]
  },
  'candidate-053': {
    ja: ["録音スタジオの技師。音に敏感で、氷の溶ける音まで録って帰る。","同じマークをつなげるのが好き。残り６点が早期ノックの目安で、実際のノックの２割以上を返されている。","順子の両端を意識して切ろう。低い残り点なら相手に先に言わせる手も。"],
    en: ["A recording engineer who even takes home the sound of melting ice.","Likes runs. Uses six as an early threshold and is undercut on over a fifth of calls.","Watch both ends of his runs. With low deadwood you might let him call."]
  },
  'candidate-230': {
    ja: ["駄菓子屋の名物おばあちゃん。お茶とおまけが大好きで、レンを今でもちゃん付けで呼ぶ。","公開札は全部数える。順子を伸ばすより小さな札を残し、ノックできればほぼ即決。４回に１回近く返される。","本人の助言どおりすぐ叩く前に、相手に返されそうな残り点か考えて。"],
    en: ["Runs a sweet shop, loves tea and freebies, and still calls the courier Little Ren.","Counts every public card. Likes low cards over extending runs, calls promptly and is undercut nearly one time in four.","Before following her quick knock advice, consider what the other hand might lay off."]
  },
  'candidate-211': {
    ja: ["深夜ラジオのパーソナリティ。曲の合間に話し始めると、スタッフが時計を指さす。","大きな数字の順子を好み、山札の空振りは嫌う。自分が捨てた札を相手に拾われた割合は32人で最も高い。","こちらの待ち札が出るかも。山札に手を伸ばす前に捨て札を確認しよう。"],
    en: ["A late-night radio host whose producer often points at the clock between records.","Loves high runs and dislikes unhelpful draws. Her discards are picked up more often than anyone else’s.","Your missing card might turn up. Check the pile before reaching for stock."]
  },
  'candidate-134': {
    ja: ["舞台女優。カーテンコールが一度で済んだ夜は、必ずこの店に顔を出す。","公開された札を全部数え、大きな数字を好む。捨て札はめったに取らず、ノックはほぼ即決。約４回に１回は返される。","代打なら少し待つ判断も大切。対戦時は早いノックに備えて手を軽く。"],
    en: ["A stage actress who comes here whenever the curtain call ends after one bow.","Tracks every public card and likes high ranks. Seldom takes the pile but knocks quickly, losing nearly a quarter of her calls.","As her stand-in, consider waiting. Against her, get light quickly."]
  },
  'candidate-144': {
    ja: ["陸上部の短距離選手。練習後も競争したがるので、コーチには靴ひもを結び直すよう言われる。","順子が好きで、確実に取れる札に弱い。捨て札取得率は32人で唯一５割超え。ノックも９割以上の機会で実行する。","拾った札の隣を渡すと一気に進む。代打なら、山札を引く選択も忘れずに。"],
    en: ["A sprinter eager to race even after practice. His coach tells him to stop and tie his shoes.","Loves runs and certainty. The only player taking over half the available discards, and calls over 90% of the time when able.","Avoid feeding neighbors. In his seat, remember the stock is an option too."]
  },
});

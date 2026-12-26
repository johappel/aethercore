/* Die Geschichten zu den Ereignissen: Auftakt (intro) und wie jede Wahl ausgeht (safe, win, lose).
   Die Regeln dazu stehen in engine.js, hier steht nur, was man liest. */
(function (root) {
  'use strict';

  const TALES = {
    'Verlassenes Schmugglerversteck': {
      intro: 'Dein Matrose stolpert über eine Wurzel, die keine ist: ein Tau, halb im Moos. Darunter eine Kiste mit dem Brandzeichen der Nachtflotte. Wer sie versteckt hat, wollte wiederkommen. Er ist es nie.',
      safe: 'Ihr lasst die Kiste, wo sie liegt. Beim Ablegen tickt sie noch immer. Vielleicht wartet sie auf jemand Mutigeren.',
      win: 'Ein Stemmeisen, ein Ruck, ein Klicken – und nichts explodiert. Münzen aus der alten Zeit rollen übers Deck. Die Mannschaft lacht zum ersten Mal seit Tagen.',
      lose: 'Das Ticken wird schneller. „Runter!“ Die Kiste zerreißt, Splitter schlagen in die Bordwand. Stundenlang redet niemand ein Wort.' },
    'Singende Sporen': {
      intro: 'Als die Sonne hinter die Splitter sinkt, beginnen die Pilze zu summen. Die älteste Stimme an Bord wird leise: Es ist ein Wiegenlied, das seit dem Krieg niemand mehr gesungen hat.',
      safe: 'Mit Tüchern vor dem Gesicht arbeitet ihr schweigend. Erst weit draußen nimmt jemand das Tuch ab und summt die Melodie weiter.',
      win: 'Die Gläser leuchten im Frachtraum. In ihrem Lied stecken Worte, alte Worte. Die Gelehrten der Turmstadt werden dafür Schlange stehen.',
      lose: 'Ein Atemzug zu viel. Die Mannschaft tanzt und weint und räumt Platz für Menschen frei, die nicht mehr leben. Verladen wird an diesem Abend wenig.' },
    'Magnetader': {
      intro: 'Der Kompass dreht sich wie ein Kreisel. Mitten im Fels klafft ein blauer Riss, aus dem es knistert: ein Splitter des Magnetherzens, das die Welt einst zusammenhielt.',
      safe: 'Ihr haltet Abstand und erntet am Rand. Das Knistern folgt euch noch, bis die Insel im Dunst verschwindet.',
      win: 'Der Kupferdorn sitzt. Blaues Licht läuft die Leitung entlang, und für einen Herzschlag zeigt der Kompass wieder nach Norden – dahin, wo früher Norden war.',
      lose: 'Ein Blitz schlägt aus dem Riss. Nägel reißen aus den Planken, der Kessel dröhnt, und es riecht lange nach verbranntem Haar.' },
    'Rankenmaul': {
      intro: 'Die Blüte hat den Lastenkran schon halb verschluckt. In ihrem Schlund glitzert Metall: Sie hat offenbar schon andere Schiffe besucht.',
      safe: 'Drei Axthiebe, die Ranke fällt. Hinter euch klappt das Maul beleidigt zu.',
      win: 'Zu zweit haltet ihr die Kiefer auf, einer kriecht hinein. Er kommt grün und stinkend zurück, die Arme voller Beute, und besteht darauf, künftig „Zahnarzt“ genannt zu werden.',
      lose: 'Das Maul schnappt zu. Bis ihr den Kameraden freigeschnitten habt, ist das Deck verwüstet. Er lebt, aber er redet nicht über Blumen.' },
    'Wrack der Morgenstern': {
      intro: 'Die Morgenstern! Als Kinder habt ihr Lieder über sie gesungen. Jetzt hängt sie kopfüber an der Klippe, und bei jedem Windstoß ächzt ihr Kiel.',
      safe: 'Ihr nehmt nur, was schon lose ist. Beim Abschied grüßt jemand zum Wrack hinüber.',
      win: 'An einem Seil baumelnd erreichst du die Kajüte. Das Logbuch ist trocken. Der letzte Eintrag: „Wir geben die Stadt nicht auf.“',
      lose: 'Der Kiel bricht. Das Wrack reißt das Seil mit, und dein Schiff bekommt den Schlag ab. Die Morgenstern verschwindet für immer im Abgrund.' },
    'Schwebende Bibliothek': {
      intro: 'Blätter wirbeln um einen Turm ohne Fundament. Auf dem obersten Absatz brennt eine Lampe. Jemand liest dort noch.',
      safe: 'Die gefangene Seite ist eine Rechnung über zwölf Fässer Lampenöl. Ein Sammler zahlt trotzdem dafür.',
      win: 'Du springst von Stufe zu Stufe, während Bücher an dir vorbeiziehen. Ganz oben hebt eine Gestalt den Kopf und winkt dich heran.',
      lose: 'Ein Schwarm aus Seiten fegt über das Deck. Bis ihr wieder etwas seht, ist die halbe Ernte liegen geblieben. Die Lampe im Turm erlischt.' },
    'Gestrandete Siedler': {
      intro: 'Eine Frau schwenkt eine brennende Decke. Hinter ihr ein Mann mit geschientem Bein und zwei Kinder, das kleinere hält einen Holzvogel. „Sieben Monate“, sagt sie. „Die Insel treibt auf den Abgrund zu.“',
      safe: 'Ihr werft Zwieback und Wasser hinüber. Die Kinder winken, bis man sie nicht mehr sieht. An Bord sagt lange niemand etwas, aber alle wissen, dass es klug war.',
      win: 'Mit dem Lastenkran holt ihr einen nach dem anderen herüber, zuletzt den Holzvogel. Die Mutter weint und lacht zugleich. „Bringt uns in die Stadt“, sagt sie, „wir werden das nie vergessen.“',
      lose: 'Der Sturm kommt, bevor der Kran fertig ist. Die Insel kippt. Das Seil brennt durch die Hände, dann ist es leer. Nur der Holzvogel liegt an Deck. Die Mannschaft ist erschüttert.' },
    'Kristallnest': {
      intro: 'Zwischen den Kristallen liegen Federn, lang wie ein Ruder. Der Schatten über euch zieht engere Kreise.',
      safe: 'Ihr atmet kaum, während ihr ladet. Der Schatten dreht noch eine Runde und verliert das Interesse.',
      win: 'Mit vollen Armen rennt ihr an Bord. Hinter euch kreischt etwas, aber ihr seid schon weg.',
      lose: 'Ein Kristall bricht mit hellem Klang. Krallen fahren über die Hülle – und aus dem Nest kommt ein zweites Kreischen.' },
    'Alter Wächter': {
      intro: '„Losung?“, knarrt der Automat. Grünspan bedeckt seine Schultern. Er bewacht eine Tür, hinter der längst nichts mehr ist als Himmel.',
      safe: 'Du verbeugst dich. Er verbeugt sich auch, sehr langsam, und deutet auf die ergiebigste Stelle der Insel.',
      win: 'Du öffnest die Klappe in seiner Brust. „Wachablösung?“, fragt er fast erleichtert, und seine Augen erlöschen. Den Kern trägst du wie etwas Lebendiges.',
      lose: 'Falsche Losung. Seine Faust trifft die Bordwand zweimal, ehe ihr ablegen könnt.' },
    'Reiche Ernte': {
      intro: 'Keine Vögel, kein Wind, nur Früchte, die schwer von den Ästen hängen. Der Jüngste an Bord fragt, warum hier sonst niemand erntet.',
      safe: 'Ihr ladet zügig und fragt nicht weiter. Als ihr ablegt, raschelt es tief im Unterholz.',
      win: 'Bis unter die Decke voll! Am Abend gibt es gebratene Früchte, und jemand holt die Fiedel heraus.',
      lose: 'Unter manchen Schalen wimmelt es. Ihr sortiert lange aus und nehmt weniger mit, als ihr gehofft hattet.' },
    'Die Einsiedlerin': {
      intro: 'Vor einer Hütte aus Schiffsblech sitzt eine alte Frau und flickt ein Windrad. „Zwanzig Jahre kein Besuch“, sagt sie, „und jetzt habt ihr es eilig?“ Auf dem Tisch liegt ein versiegelter Brief an die Turmstadt.',
      safe: 'Du steckst den Brief ein. „Er ist für meinen Sohn“, sagt sie leise. „Falls er noch lebt.“',
      win: 'Gemeinsam bringt ihr das Windrad zum Drehen. Sie mustert dich lange. „Du fragst nicht, was du dafür bekommst. Komm mit.“',
      lose: 'Das Windrad zerlegt sich beim ersten Stoß. Sie schimpft, ihr flickt es bis zum Abend, und sie schimpft weiter. Für die Ernte bleibt weniger Zeit.' },
    'Der fahrende Händler': {
      intro: 'Ein Händler sitzt auf seinen Ballen, sein Segel in Fetzen. „Piraten“, sagt er. „Oder ich habe schlecht geknotet. Fliegt ihr mir voraus, teile ich den Gewinn.“',
      safe: 'Ihr tauscht Ladung gegen Münzen. Er zählt zweimal nach, ihr dreimal.',
      win: 'Ihr flickt sein Segel und lotst ihn durch die Trümmer. „Im Hafen“, ruft er, „wartet mein Dank!“',
      lose: 'Im Trümmerfeld reißt sein Segel erneut, sein Kahn kracht in eure Seite. Er flucht, ihr flickt, die Freundschaft endet hier.' },
    /* Fortsetzungen */
    'Die Brut erwacht': {
      intro: 'Aus dem zerbrochenen Nest schiebt sich ein nasser Kopf. Das Junge schreit nach seiner Mutter, und die Mutter antwortet.',
      safe: 'Ihr werft ihr ein paar Vorräte hin und dreht ab. Sie bleibt bei ihrem Jungen.',
      win: 'Leuchtfeuer, Lärm, Mut: Die Mutter weicht zurück. Im Nest liegt, was sie jahrelang gesammelt hat.',
      lose: 'Sie verteidigt ihr Kind, wie ihr das eure verteidigt hättet. Das Schiff trägt die Spuren.' },
    'Der letzte Bibliothekar': {
      intro: 'Er ist uralt und trägt eine Brille ohne Gläser. „Der Rat hat mich vergessen“, sagt er. „Ich habe sein Siegel nicht vergessen. Sortiert ihr mit mir das letzte Regal?“',
      safe: 'Du lehnst höflich ab. Er drückt dir ein Lesezeichen aus Silber in die Hand und liest weiter.',
      win: 'Als das letzte Buch steht, öffnet er eine Schublade. „Wer aufräumt, darf regieren“, sagt er und legt dir das Siegel in die Hand.',
      lose: 'Das Regal kippt, der Turm schwankt. Ihr rettet den Alten, aber nicht alles, was an Bord lag.' },
    'Ihr Versteck': {
      intro: 'Hinter der Hütte hebt sie eine Bodenplatte. „Mein Mann hat die ersten Häuser der Turmstadt gezeichnet.“',
      safe: '„Behalt es“, sagst du. Sie lächelt und gibt dir stattdessen Münzen mit auf den Weg.',
      win: 'Vergilbte Pläne, sauber gerollt. „Baut etwas, in dem man alt werden kann.“',
      lose: 'Die Leiter bricht. Ihr kommt mit Schrammen wieder hoch, die Pläne bleiben unten.' },
    'Das Floß der Gestrandeten': {
      intro: 'Drei Gestalten winken mit einem Hemd. Ihr Floß ist kaum mehr als ein paar Planken. „Wir kennen in der Stadt jeden, der anpacken kann“, ruft die Älteste.',
      safe: 'Ihr werft Wasser und Zwieback hinüber. Zum Dank fliegt eine Münze zurück.',
      win: 'An Bord erzählen sie drei Abende lang. Am Ende schreibt die Älteste dir ein paar Zeilen: „Zeig das, und jeder Werber hört dir zu.“',
      lose: 'Sie essen, was sie finden, und gehen am ersten Felsen ohne ein Wort von Bord.' },
    'Signalfeuer der Karawane': {
      intro: 'Drei bunte Feuer im Dunst: die Händlerkarawane. Ihre Schiffe liegen Bordwand an Bordwand, dazwischen wird gefeilscht.',
      safe: 'Ihr winkt, sie winken. Ein Bündel Ladung treibt herüber, das niemand mehr wollte.',
      win: 'Die Karawanenmeisterin drückt dir eine durchlöcherte Münze in die Hand. „Damit handelt ihr mit uns, wann ihr wollt.“',
      lose: 'Beim Anlegen kracht ihr gegen einen Ausleger. Die Karawane zieht fluchend weiter.' },
  };

  root.AetherTales = TALES;
  if (typeof module !== 'undefined') module.exports = TALES;
})(typeof window !== 'undefined' ? window : globalThis);

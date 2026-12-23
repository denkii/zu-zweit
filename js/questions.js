// The number of a question is saved with the answers: only ever add at the end, never move or delete.
import { dayNumber } from './day.js'
const LIST = `
Was hat dich heute zum Lächeln gebracht?|What made you smile today?
Was war dein erster Eindruck von mir?|What was your first impression of me?
Welches Lied erinnert dich an uns?|Which song reminds you of us?
Was möchtest du beim nächsten Treffen als Erstes tun?|What do you want to do first when we meet again?
Welcher Tag mit mir war bis jetzt der schönste?|Which day with me was the best so far?
Was hast du heute gegessen, und hätte es mir geschmeckt?|What did you eat today, and would I have liked it?
Wo würdest du gern mit mir aufwachen?|Where would you like to wake up with me?
Was magst du an deinem Zuhause am meisten?|What do you like most about your home?
Welche kleine Gewohnheit von mir magst du?|Which little habit of mine do you like?
Wovor hattest du als Kind Angst?|What were you afraid of as a child?
Was wäre unser perfekter Sonntag?|What would our perfect Sunday be?
Worauf bist du diese Woche stolz?|What are you proud of this week?
Welches Essen sollen wir zusammen kochen lernen?|Which dish should we learn to cook together?
Was riecht für dich nach Zuhause?|What smells like home to you?
Welche Reise machen wir irgendwann?|Which trip will we take one day?
Wann hast du zuletzt laut gelacht?|When did you last laugh out loud?
Was hilft dir, wenn du traurig bist?|What helps you when you are sad?
Welcher Film passt zu uns?|Which film suits us?
Was würdest du mir jetzt gern zeigen?|What would you like to show me right now?
Welche Farbe hat dein Tag heute?|What colour is your day today?
Was wolltest du als Kind werden?|What did you want to be as a child?
Welches Kompliment hast du nie vergessen?|Which compliment have you never forgotten?
Wie sieht ein guter Morgen für dich aus?|What does a good morning look like for you?
Was sollen wir zusammen lernen?|What should we learn together?
Welcher Ort in deiner Stadt gehört uns?|Which place in your town is ours?
Was hast du von deiner Familie gelernt?|What did you learn from your family?
Wofür bist du heute dankbar?|What are you thankful for today?
Was würdest du mit einem freien Tag machen?|What would you do with a free day?
Welches Foto von uns magst du am liebsten?|Which photo of us do you like best?
Was ist das Mutigste, das du je getan hast?|What is the bravest thing you have ever done?
Was vermisst du gerade am meisten?|What do you miss most right now?
Wie möchtest du getröstet werden?|How do you like to be comforted?
Welche Jahreszeit ist deine, und warum?|Which season is yours, and why?
Was war heute schwierig?|What was difficult today?
Welches Buch oder welche Geschichte hat dich verändert?|Which book or story changed you?
Was machen wir an einem Regentag zusammen?|What do we do together on a rainy day?
Welchen Spitznamen würdest du mir heute geben?|Which nickname would you give me today?
Wann hast du gemerkt, dass du mich magst?|When did you notice that you like me?
Was kannst du besser als ich?|What can you do better than me?
Was kann ich besser als du?|What can I do better than you?
Welche Tradition sollen wir anfangen?|Which tradition should we start?
Was würdest du auf eine einsame Insel mitnehmen?|What would you take to a desert island?
Wer hat dich heute überrascht?|Who surprised you today?
Wie klingt es gerade um dich herum?|What does it sound like around you right now?
Welches Tier wären wir zusammen?|Which animal would we be together?
Was macht dich sofort ruhig?|What makes you calm at once?
Was soll in unserer Wohnung nie fehlen?|What should never be missing from our home?
Welche Frage wolltest du mir schon lange stellen?|Which question have you wanted to ask me for a long time?
Was war das beste Geschenk deines Lebens?|What was the best present of your life?
Was würde dein jüngeres Ich über dich denken?|What would your younger self think of you?
Welches Wort beschreibt uns heute?|Which word describes us today?
Womit kann ich dir diese Woche helfen?|What can I help you with this week?
Welcher Traum ist dir im Kopf geblieben?|Which dream has stayed in your mind?
Was bestellst du immer im Restaurant?|What do you always order at a restaurant?
Welche Sprache würdest du gern sofort können?|Which language would you like to speak right away?
Was ist dein liebstes Wort auf Deutsch?|What is your favourite word in German?
Was hat dir heute gefehlt?|What was missing for you today?
Wann fühlst du dich ganz wie du selbst?|When do you feel completely like yourself?
Welches Spiel gewinnst du immer?|Which game do you always win?
Was sollten mehr Menschen über dich wissen?|What should more people know about you?
Wie feiern wir unseren nächsten Jahrestag?|How do we celebrate our next anniversary?
Was machst du als Letztes, bevor du schläfst?|What is the last thing you do before you sleep?
Welche Erinnerung mit mir ist lustig?|Which memory with me is funny?
Worüber hast du deine Meinung geändert?|What have you changed your mind about?
Was würdest du kaufen, wenn Geld egal wäre?|What would you buy if money did not matter?
Wer war dein bester Freund oder deine beste Freundin als Kind?|Who was your best friend as a child?
Was möchtest du in einem Jahr können?|What do you want to be able to do in a year?
Welcher Geruch erinnert dich an mich?|Which smell reminds you of me?
Was hat dich diese Woche geärgert?|What annoyed you this week?
Meer oder Berge, und was machen wir dort?|Sea or mountains, and what do we do there?
Was ist an der Entfernung manchmal auch gut?|What is sometimes good about the distance?
Was ist an der Entfernung am schwersten?|What is hardest about the distance?
Welches Kleidungsstück von mir würdest du behalten?|Which piece of my clothing would you keep?
Was wünschst du dir für deine Familie?|What do you wish for your family?
Wann warst du zuletzt richtig nervös?|When were you last really nervous?
Welche Serie schauen wir als Nächstes?|Which series do we watch next?
Was war dein liebstes Schulfach?|What was your favourite subject at school?
Welchen Rat gibst du oft?|Which advice do you often give?
Was tust du, wenn dir langweilig ist?|What do you do when you are bored?
Wie zeigst du, dass du jemanden liebst?|How do you show that you love somebody?
Woran merkst du, dass ich dich liebe?|How can you tell that I love you?
Welches Fest magst du am liebsten?|Which holiday do you like best?
Was sollen wir unbedingt einmal essen?|What do we absolutely have to eat one day?
Was ist dir heute Schönes aufgefallen?|What beautiful thing did you notice today?
Welche Superkraft hättest du gern?|Which superpower would you like to have?
Was hast du noch nie jemandem erzählt?|What have you never told anybody?
Wie stellst du dir unser erstes Zuhause vor?|How do you imagine our first home?
Was packst du ein, wenn du mich besuchst?|What do you pack when you visit me?
Welcher Mensch inspiriert dich?|Who inspires you?
Was war dein schönster Geburtstag?|What was your best birthday?
Welche Kleinigkeit macht dich glücklich?|Which small thing makes you happy?
Wie würdest du mich einem Fremden beschreiben?|How would you describe me to a stranger?
Was möchtest du öfter von mir hören?|What would you like to hear from me more often?
Welches Lied hörst du gerade oft?|Which song do you listen to a lot right now?
Was würdest du an deinem Alltag ändern?|What would you change about your everyday life?
Früh aufstehen oder lange wach bleiben?|Getting up early or staying up late?
Welches Land soll ich durch deine Augen sehen?|Which country should I see through your eyes?
Was hast du heute gelernt?|What did you learn today?
Wo hast du dich als Kind versteckt?|Where did you hide as a child?
Welche drei Dinge liegen gerade neben dir?|Which three things are next to you right now?
Was wäre der Titel deines Tages?|What would be the title of your day?
Was machen wir, wenn wir 70 sind?|What do we do when we are 70?
Welcher Abschied war der schwerste?|Which goodbye was the hardest?
Welches Wiedersehen war das schönste?|Which reunion was the best?
Worüber können wir zusammen lachen?|What can we laugh about together?
Was soll ich morgen für dich tun?|What should I do for you tomorrow?
Welche Pflanze oder Blume passt zu mir?|Which plant or flower suits me?
Was ist deine liebste Uhrzeit?|What is your favourite time of day?
Welchen Moment würdest du noch einmal erleben?|Which moment would you live again?
Was war deine beste Entscheidung?|What was your best decision?
Welchen Ort möchtest du nie wieder sehen?|Which place do you never want to see again?
Was würdest du mich im Schlaf fragen?|What would you ask me while I sleep?
Was gibt dir Kraft?|What gives you strength?
Welche Aufgabe im Haushalt darf ich haben?|Which household task may I have?
Was ist dein liebstes Frühstück?|What is your favourite breakfast?
Womit überrasche ich dich am besten?|What is the best way to surprise you?
Was hat sich an dir verändert, seit wir uns kennen?|What has changed about you since we met?
Was soll nächste Woche passieren?|What should happen next week?
Welchen Brief würdest du gern bekommen?|Which letter would you like to get?
Was sagst du mir heute zum Einschlafen?|What do you say to me tonight before we sleep?
Welche Strasse aus deiner Kindheit zeigst du mir?|Which street from your childhood will you show me?
Was ist gerade dein Lieblingsding?|What is your favourite thing right now?
Wann hast du zuletzt etwas zum ersten Mal gemacht?|When did you last do something for the first time?
Was macht uns zu einem guten Team?|What makes us a good team?`
export const QUESTIONS = LIST.trim().split('\n').map(line => { const [de, en] = line.split('|'); return { de, en } })
export const questionFor = day => ((dayNumber(day) % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length

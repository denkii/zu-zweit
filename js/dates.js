// What the dates are made of. Every round takes the next items of a list, so nothing comes twice before the list is through.
// Only ever add at the end of a list: a round that has begun points to places in it.
import { dayNumber } from './day.js'
const two = text => text.trim().split('\n').map(line => { const [de, en] = line.split('|'); return { de, en } })

// steps: how many times each of the two plays in one round. kind: plain (both answer the same), riddle (make one, then guess), turns, live (only together).
const g = (face, kind, steps, de, en, rule_de, rule_en) => ({ face, kind, steps, name: { de, en }, rule: { de: rule_de, en: rule_en } })
export const GAMES = {
  who: g('👉', 'plain', 8, 'Wer von uns?', 'Which of us?', 'Du, dein Schatz oder beide? Denkt ihr dasselbe?', 'You, your love or both? Do you think the same?'),
  know: g('💘', 'plain', 6, 'Kennst du mich?', 'Do you know me?', 'Wähle für dich. Dann rate, was dein Schatz wählt.', 'Choose for yourself. Then guess what your love chooses.'),
  twin: g('🧠', 'plain', 5, 'Ein Gedanke', 'One thought', 'Schreibt beide ein Wort. Ziel ist dasselbe Wort.', 'Both write one word. The goal is the same word.'),
  rps: g('✂️', 'plain', 5, 'Schere, Stein, Papier', 'Rock, paper, scissors', 'Fünf Runden. Wer verliert, schuldet einen Kuss.', 'Five rounds. Whoever loses owes a kiss.'),
  clock: g('⏱️', 'plain', 3, 'Innere Uhr', 'Inner clock', 'Stoppe die Zeit im Kopf. Wer liegt näher?', 'Stop the time in your head. Who is closer?'),
  stars: g('🌠', 'plain', 1, 'Sternenfänger', 'Star catcher', 'Fang in 25 Sekunden so viele Sterne, wie du kannst.', 'Catch as many stars as you can in 25 seconds.'),
  four: g('🔴', 'turns', 0, 'Vier gewinnt', 'Four in a row', 'Vier in einer Reihe gewinnen. Immer abwechselnd.', 'Four in a row wins. Take turns.'),
  memory: g('🃏', 'turns', 0, 'Memory', 'Memory', 'Findet zusammen alle acht Paare. Immer abwechselnd.', 'Find all eight pairs together. Take turns.'),
  story: g('📖', 'turns', 0, 'Unsere Geschichte', 'Our story', 'Jeder schreibt einen Satz. Nach acht Sätzen ist sie fertig.', 'Each writes one sentence. After eight it is finished.'),
  lie: g('🤥', 'riddle', 2, 'Zwei Wahrheiten, eine Lüge', 'Two truths, one lie', 'Schreib drei Sätze über dich. Einer ist gelogen.', 'Write three sentences about yourself. One is a lie.'),
  emoji: g('🧩', 'riddle', 2, 'Emoji-Rätsel', 'Emoji riddle', 'Erkläre etwas nur mit Emojis. Dein Schatz rät.', 'Explain something with emojis only. Your love guesses.'),
  draw: g('🎨', 'riddle', 2, 'Rate mein Bild', 'Guess my drawing', 'Male ein Wort. Dein Schatz rät, was es ist.', 'Draw a word. Your love guesses what it is.'),
  paint: g('🖌️', 'live', 0, 'Gemeinsam malen', 'Paint together', 'Eine Leinwand, zwei Finger. Ihr seht jeden Strich sofort.', 'One canvas, two fingers. You see every line at once.'),
}
// Own cards go into these; the number says how many fit into one round (the database knows the same numbers).
export const OWN = { who: 8, know: 6, twin: 5, story: 1 }

export const WHO = two(`
Wer schläft zuerst ein?|Who falls asleep first?
Wer lacht im falschen Moment?|Who laughs at the wrong moment?
Wer verläuft sich trotz Karte?|Who gets lost even with a map?
Wer sagt öfter „Ich liebe dich“?|Who says “I love you” more often?
Wer würde länger in der Wildnis überleben?|Who would survive longer in the wild?
Wer isst dem anderen die Pommes weg?|Who steals the other one's fries?
Wer braucht länger im Bad?|Who takes longer in the bathroom?
Wer gibt beim Streiten zuerst nach?|Who gives in first in an argument?
Wer weint bei Filmen?|Who cries at films?
Wer hat mehr Fotos vom anderen?|Who has more photos of the other one?
Wer plant lieber alles genau?|Who prefers to plan everything?
Wer tanzt in der Küche?|Who dances in the kitchen?
Wer ist am Morgen unausstehlich?|Who is unbearable in the morning?
Wer würde bei einer Quizshow gewinnen?|Who would win a quiz show?
Wer hat zuerst gewusst, dass es Liebe ist?|Who knew first that it was love?
Wer vergisst, wo der Schlüssel ist?|Who forgets where the keys are?
Wer spricht mit Tieren wie mit Menschen?|Who talks to animals like to people?
Wer kocht besser?|Who cooks better?
Wer ist mutiger?|Who is braver?
Wer schreibt die längeren Nachrichten?|Who writes the longer messages?
Wer kauft zu viele Snacks?|Who buys too many snacks?
Wer singt unter der Dusche?|Who sings in the shower?
Wer wird eher berühmt?|Who is more likely to become famous?
Wer merkt sich jedes kleine Detail?|Who remembers every little detail?
Wer macht zuerst Quatsch?|Who starts the nonsense?
Wer friert immer?|Who is always cold?
Wer nimmt mehr Platz im Bett?|Who takes more space in the bed?
Wer fährt besser Auto?|Who drives better?
Wer kann besser Geheimnisse behalten?|Who is better at keeping secrets?
Wer würde einen Marathon laufen?|Who would run a marathon?
Wer ist eifersüchtiger?|Who is more jealous?
Wer packt den Koffer in letzter Minute?|Who packs at the last minute?
Wer hat den besseren Musikgeschmack?|Who has the better taste in music?
Wer ist am Handy zuerst wieder da?|Who is back on the phone first?
Wer redet im Schlaf?|Who talks in their sleep?
Wer macht die besseren Geschenke?|Who gives the better presents?
Wer schaut heimlich die Serie weiter?|Who secretly watches the series ahead?
Wer bleibt bei Spinnen ruhig?|Who stays calm around spiders?
Wer ist der grössere Dickkopf?|Who is more stubborn?
Wer kommt zu spät?|Who is late?
Wer würde den Heiratsantrag machen?|Who would propose?
Wer hat die verrückteren Träume?|Who has the crazier dreams?
Wer ist bei Fremden schüchterner?|Who is shyer with strangers?
Wer kann besser massieren?|Who gives the better massage?
Wer bestellt im Restaurant immer dasselbe?|Who always orders the same at a restaurant?
Wer hebt alles auf?|Who keeps everything?
Wer flirtet besser?|Who flirts better?
Wer wäre der strengere Elternteil?|Who would be the stricter parent?
Wer braucht mehr Umarmungen?|Who needs more hugs?
Wer erfindet die besseren Ausreden?|Who makes up the better excuses?
Wer würde nach Australien auswandern?|Who would move to Australia?
Wer räumt lieber auf?|Who prefers tidying up?
Wer schreit im Horrorfilm?|Who screams in a horror film?
Wer isst schneller?|Who eats faster?
Wer hat zuerst Heimweh?|Who gets homesick first?
Wer gewinnt beim Armdrücken?|Who wins at arm wrestling?
Wer würde mit einem Ausserirdischen reden?|Who would talk to an alien?
Wer hat den schöneren Schlafanzug?|Who has the nicer pyjamas?
Wer denkt gerade öfter an den anderen?|Who is thinking of the other one more right now?
Wer verliert schlechter?|Who is the worse loser?
Wer könnte ohne Internet leben?|Who could live without the internet?
Wer macht mehr Komplimente?|Who gives more compliments?
Wer wird im Alter noch verrückter?|Who gets even crazier with age?
Wer rennt am Flughafen los?|Who starts running at the airport?`)

export const KNOW = two(`
Berge / Meer|Mountains / Sea
Süss / Salzig|Sweet / Salty
Früh aufstehen / Lange wach bleiben|Get up early / Stay up late
Anrufen / Schreiben|Call / Text
Sommer / Winter|Summer / Winter
Hund / Katze|Dog / Cat
Zelt / Hotel|Tent / Hotel
Kino / Konzert|Cinema / Concert
Zurück in die Vergangenheit / Ab in die Zukunft|Back to the past / Off to the future
Fliegen können / Unsichtbar sein|Being able to fly / Being invisible
Pizza / Pasta|Pizza / Pasta
Grosse Party / Abend zu zweit|Big party / Evening for two
Kaffee / Tee|Coffee / Tea
Stadt / Dorf|City / Village
Buch / Film|Book / Film
Regen am Fenster / Sonne auf der Haut|Rain on the window / Sun on the skin
Überraschung / Plan|Surprise / Plan
Kuss auf die Stirn / Kuss auf die Hand|Kiss on the forehead / Kiss on the hand
Lachen bis zum Weinen / Reden bis zum Morgen|Laugh until you cry / Talk until morning
Tanzen / Zuschauen|Dance / Watch
Zug / Flugzeug|Train / Plane
Kochen / Bestellen|Cook / Order in
Schokolade / Chips|Chocolate / Crisps
Mehr Zeit / Mehr Geld|More time / More money
Sonnenaufgang / Sonnenuntergang|Sunrise / Sunset
Langer Spaziergang / Langes Bad|Long walk / Long bath
Lustiger Film / Trauriger Film|Funny film / Sad film
Selbst gemachtes Geschenk / Gekauftes Geschenk|Homemade present / Bought present
Achterbahn / Riesenrad|Roller coaster / Ferris wheel
Alte Freunde treffen / Neue Leute kennenlernen|Meet old friends / Get to know new people
Schnee / Strand|Snow / Beach
Haus mit Garten / Wohnung mit Aussicht|House with a garden / Flat with a view
Singen / Malen|Sing / Paint
Der grosse Löffel / Der kleine Löffel|The big spoon / The little spoon
Frühstück im Bett / Dinner im Restaurant|Breakfast in bed / Dinner at a restaurant
Alle Sprachen sprechen / Alle Instrumente spielen|Speak every language / Play every instrument
Handy verlieren / Schlüssel verlieren|Lose the phone / Lose the keys
Nie mehr Musik / Nie mehr Filme|No more music / No more films
Blumen / Brief|Flowers / Letter
Brettspiel / Videospiel|Board game / Video game
Turnschuhe / Barfuss|Trainers / Barefoot
Museum / Freizeitpark|Museum / Theme park
Eis / Kuchen|Ice cream / Cake
Zu früh da sein / Zu spät kommen|Be too early / Be too late
Kleine Hochzeit / Grosse Hochzeit|Small wedding / Big wedding
Inselurlaub / Rundreise|Island holiday / Road trip
Zuhören / Erzählen|Listen / Tell stories
Den ersten Kuss nochmals erleben / Das erste Treffen nochmals erleben|Relive the first kiss / Relive the first meeting`)

export const TWIN = two(`
Etwas, das man am Strand findet|Something you find on a beach
Ein Tier mit vier Beinen|An animal with four legs
Etwas Rotes|Something red
Das beste Essen der Welt|The best food in the world
Etwas in unserer Tasche|Something in our bag
Ein Land, in das wir reisen|A country we travel to
Etwas, das gut riecht|Something that smells good
Ein Wort für uns|A word for us
Etwas Kaltes|Something cold
Was macht man am Sonntag?|What do you do on a Sunday?
Eine Eissorte|An ice cream flavour
Etwas, das fliegt|Something that flies
Etwas im Kühlschrank|Something in the fridge
Ein Musikinstrument|A musical instrument
Ein Grund zu lachen|A reason to laugh
Etwas Weiches|Something soft
Ein Beruf|A job
Etwas, das man verliert|Something you lose
Ein Gemüse|A vegetable
Etwas Romantisches|Something romantic
Ein Möbelstück|A piece of furniture
Etwas, das laut ist|Something loud
Eine Farbe für die Liebe|A colour for love
Etwas am Himmel|Something in the sky
Ein Getränk|A drink
Etwas, vor dem man Angst hat|Something you are afraid of
Eine Stadt|A city
Etwas, das man schenkt|Something you give as a present
Ein Tier im Wasser|An animal in the water
Etwas, das wir vermissen|Something we miss
Etwas Rundes|Something round
Ein Kleidungsstück|A piece of clothing
Etwas, das glitzert|Something that glitters
Ein Gefühl|A feeling
Etwas, das man zu zweit macht|Something you do as a pair
Ein Hobby|A hobby
Etwas im Wald|Something in the forest
Ein Kosename|A pet name
Etwas, das zu schnell vorbei ist|Something that is over too soon
Das erste Ding nach dem Aufwachen|The first thing after waking up`)

export const DRAW = two(`
Haus|House
Katze|Cat
Pizza|Pizza
Flugzeug|Plane
Regenschirm|Umbrella
Schneemann|Snowman
Kuss|Kiss
Fahrrad|Bicycle
Sonne|Sun
Elefant|Elephant
Brille|Glasses
Leuchtturm|Lighthouse
Herz|Heart
Fisch|Fish
Kaktus|Cactus
Eis|Ice cream
Brücke|Bridge
Gitarre|Guitar
Schildkröte|Turtle
Rakete|Rocket
Kuchen|Cake
Zug|Train
Schmetterling|Butterfly
Krone|Crown
Anker|Anchor
Koffer|Suitcase
Banane|Banana
Zelt|Tent
Schnecke|Snail
Ring|Ring
Vulkan|Volcano
Socke|Sock
Palme|Palm tree
Uhr|Clock
Spinne|Spider
Tasse|Cup
Hase|Rabbit
Insel|Island
Kerze|Candle
Roboter|Robot
Blume|Flower
Schlüssel|Key
Pinguin|Penguin
Regenbogen|Rainbow
Geist|Ghost
Brief|Letter
Burg|Castle
Schlange|Snake
Ballon|Balloon
Bett|Bed
Pilz|Mushroom
Löwe|Lion
Hut|Hat
Leiter|Ladder
Mond|Moon
Wal|Whale
Burger|Burger
Kamera|Camera
Baum|Tree
Schere|Scissors`)

export const EMOJI = two(`
Ein Film, den ihr beide kennt|A film you both know
Eine Erinnerung an euch|A memory of you two
Ein Lied|A song
Was du heute gemacht hast|What you did today
Ein Ort, an dem ihr wart|A place you have been to
Ein Märchen|A fairy tale
Was ihr beim nächsten Treffen macht|What you will do when you next meet
Eine Serie|A series
Ein Essen, das ihr mögt|A meal you like
Etwas, das dich an deinem Schatz verrückt macht|Something about your love that drives you crazy`)

export const STORY = two(`
Als wir am Flughafen ankamen, war etwas mit unserem Koffer anders.|When we got to the airport, something about our suitcase was different.
Um Mitternacht klopfte es, und vor der Tür stand ein Pinguin.|At midnight there was a knock, and a penguin stood at the door.
Unser Hotelzimmer hatte eine Tür, die auf keinem Plan stand.|Our hotel room had a door that was not on any map.
Eines Morgens wachten wir auf und hatten die Körper getauscht.|One morning we woke up and had swapped bodies.
Das Flugzeug landete, aber nicht dort, wo wir hinwollten.|The plane landed, but not where we wanted to go.
Im Jahr 2070 sitzen wir auf einer Bank und lachen über etwas.|In the year 2070 we sit on a bench and laugh about something.
Die alte Frau auf dem Markt schenkte uns einen Schlüssel.|The old woman at the market gave us a key.
Unser erstes gemeinsames Haustier konnte sprechen.|Our first pet together could talk.
Wir hatten genau eine Stunde Zeit, um die Welt zu retten.|We had exactly one hour to save the world.
In der Flaschenpost stand unser beider Name.|The message in the bottle had both our names on it.
Plötzlich fiel in der ganzen Stadt der Strom aus.|Suddenly the power went out in the whole city.
Der Koch kam aus der Küche und sagte nur ein Wort zu uns.|The chef came out of the kitchen and said just one word to us.`)

export const CARDS = ['🍓', '🐙', '🌵', '🍕', '🚲', '🎈', '🦊', '🌙', '🍩', '⚓', '🐢', '🎸', '🍄', '🚀', '🐝', '🌻', '🧦', '🍉', '🦩', '☂️', '🐳', '🥐', '🎲', '🔑']

// The date of the week: a mood, what to get ready, three games and something to talk about.
const d = (face, sky, games, de, en) => ({ face, sky, games, de: { name: de[0], ready: de[1], talk: de[2] }, en: { name: en[0], ready: en[1], talk: en[2] } })
export const THEMES = [
  d('❄️', 'winter', ['memory', 'know', 'story'], ['Winterabend zu zweit', 'Decke, Kerze und etwas Warmes zu trinken.', 'Welcher Moment aus diesem Jahr gehört nur uns?'], ['Winter evening for two', 'A blanket, a candle and something warm to drink.', 'Which moment of this year belongs only to us?']),
  d('🗼', 'dusk', ['who', 'draw', 'twin'], ['Ein Abend in Paris', 'Zieht euch schön an. Dazu Brot, Käse und Musik aus Frankreich.', 'Wohin fliegen wir, wenn Geld egal ist?'], ['An evening in Paris', 'Dress up. Add bread, cheese and French music.', 'Where do we fly if money does not matter?']),
  d('🍕', 'gold', ['rps', 'clock', 'lie'], ['Pizza-Nacht', 'Beide holen oder backen Pizza. Esst gleichzeitig am Video.', 'Was war unser lustigstes Essen?'], ['Pizza night', 'Both get or bake pizza. Eat at the same time on video.', 'What was our funniest meal?']),
  d('🌌', 'aurora', ['stars', 'know', 'emoji'], ['Sterne gucken', 'Geht ans Fenster oder nach draussen. Sucht beide den Mond.', 'Was wünschst du dir für uns in fünf Jahren?'], ['Stargazing', 'Go to the window or outside. Both look for the moon.', 'What do you wish for us in five years?']),
  d('🍿', 'night', ['emoji', 'who', 'four'], ['Kino auf dem Sofa', 'Popcorn bereit, Licht aus. Startet denselben Film auf drei.', 'Wer spielt uns in unserem Film?'], ['Cinema on the sofa', 'Popcorn ready, lights off. Start the same film on three.', 'Who plays us in our film?']),
  d('🥐', 'dawn', ['twin', 'rps', 'draw'], ['Frühstück, egal wie spät', 'Etwas zum Frühstücken. Bei einem von euch ist es vielleicht Abend.', 'Wie sieht unser perfekter Sonntag aus?'], ['Breakfast at any hour', 'Something for breakfast. For one of you it may be evening.', 'What does our perfect Sunday look like?']),
  d('🏖️', 'ocean', ['stars', 'four', 'know'], ['Strand ohne Sand', 'Sonnenbrille auf, Eis in die Hand, Heizung hoch.', 'Was machen wir am ersten Tag, wenn wir uns wiedersehen?'], ['A beach without sand', 'Sunglasses on, ice cream in hand, heating up.', 'What do we do on the first day when we meet again?']),
  d('👩‍🍳', 'forest', ['clock', 'who', 'memory'], ['Kochduell', 'Drei gleiche Zutaten. Beide kochen 30 Minuten etwas daraus.', 'Welches Essen schmeckt nach zu Hause?'], ['Cook-off', 'The same three ingredients. Both cook for 30 minutes.', 'Which meal tastes like home?']),
  d('💃', 'galaxy', ['twin', 'stars', 'rps'], ['Tanz im Wohnzimmer', 'Jeder sucht drei Lieder aus. Tanzt, bis jemand lacht.', 'Welches Lied soll auf unserer Hochzeit laufen?'], ['Dance in the living room', 'Each picks three songs. Dance until somebody laughs.', 'Which song should play at our wedding?']),
  d('🖼️', 'lavender', ['draw', 'paint', 'story'], ['Museum für uns', 'Papier und Stifte. Malt euch gegenseitig in zehn Minuten.', 'Was findest du an mir am schönsten?'], ['A museum for us', 'Paper and pens. Draw each other in ten minutes.', 'What do you find most beautiful about me?']),
  d('🧭', 'day', ['know', 'emoji', 'four'], ['Reise planen', 'Karte öffnen, Augen zu, Finger drauf. Dorthin geht es.', 'Was muss auf unsere nächste Reise mit?'], ['Plan a trip', 'Open a map, eyes closed, finger down. That is where you go.', 'What has to come along on our next trip?']),
  d('🌸', 'blossom', ['lie', 'memory', 'who'], ['Erinnerungen', 'Jeder sucht fünf alte Fotos und zeigt sie der Reihe nach.', 'Wann hast du gemerkt, dass du mich liebst?'], ['Memories', 'Each finds five old photos and shows them one by one.', 'When did you notice that you love me?']),
]
export const themeOf = monday => { const n = Math.floor((dayNumber(monday) - dayNumber('2026-12-21')) / 7); return THEMES[((n % THEMES.length) + THEMES.length) % THEMES.length] }

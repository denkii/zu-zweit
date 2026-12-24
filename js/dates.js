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
Wer rennt am Flughafen los?|Who starts running at the airport?
Wer schickt mehr Sprachnachrichten?|Who sends more voice messages?
Wer schläft beim Film ein?|Who falls asleep during the film?
Wer trinkt mehr Kaffee?|Who drinks more coffee?
Wer sagt zuerst Entschuldigung?|Who says sorry first?
Wer ist besser im Kopfrechnen?|Who is better at mental arithmetic?
Wer fängt ein neues Hobby an und hört wieder auf?|Who starts a new hobby and drops it again?
Wer würde bei einem Zombie-Angriff überleben?|Who would survive a zombie attack?
Wer klaut die Decke?|Who steals the blanket?
Wer liest die Anleitung?|Who reads the manual?
Wer hat mehr Apps, die niemand braucht?|Who has more apps that nobody needs?
Wer spart besser?|Who is better at saving money?
Wer lacht über die eigenen Witze?|Who laughs at their own jokes?
Wer hat die besseren Filmtipps?|Who has the better film tips?
Wer könnte eine Woche schweigen?|Who could stay silent for a week?
Wer kennt mehr Liedtexte auswendig?|Who knows more lyrics by heart?
Wer probiert jedes Essen?|Who tries any food?
Wer stellt sich mehr Wecker?|Who sets more alarms?
Wer hat als Kind mehr angestellt?|Who got into more trouble as a child?
Wer tröstet besser?|Who is better at comforting?
Wer würde sich ein Tattoo stechen lassen?|Who would get a tattoo?
Wer findet immer den besten Platz?|Who always finds the best seat?
Wer ist abergläubischer?|Who is more superstitious?
Wer erzählt die besseren Geschichten?|Who tells the better stories?
Wer vergisst Geburtstage?|Who forgets birthdays?
Wer würde im Lotto gewinnen und es niemandem sagen?|Who would win the lottery and tell nobody?
Wer macht mehr Selfies?|Who takes more selfies?
Wer ist schneller beleidigt?|Who is offended faster?
Wer hat den besseren Orientierungssinn?|Who has the better sense of direction?
Wer bringt den anderen öfter zum Lachen?|Who makes the other one laugh more often?
Wer kann nicht Nein sagen?|Who cannot say no?
Wer wäre der bessere Spion?|Who would be the better spy?
Wer hat mehr Schuhe?|Who has more shoes?
Wer isst nachts am Kühlschrank?|Who eats at the fridge at night?
Wer ist geduldiger?|Who is more patient?
Wer redet beim Film dazwischen?|Who talks during the film?
Wer hat die bessere Handschrift?|Who has the better handwriting?
Wer würde zuerst auf einen Berg steigen?|Who would climb a mountain first?
Wer verliebt sich in jeden Hund?|Who falls in love with every dog?
Wer kann länger böse sein?|Who can stay angry longer?
Wer plant schon den nächsten Besuch?|Who is already planning the next visit?
Wer war beim ersten Treffen nervöser?|Who was more nervous at the first meeting?
Wer hat die schönere Stimme?|Who has the nicer voice?
Wer braucht länger, um sich zu entscheiden?|Who takes longer to decide?
Wer glaubt mehr an Horoskope?|Who believes in horoscopes more?
Wer würde nackt baden gehen?|Who would go skinny-dipping?
Wer kitzelt zuerst?|Who starts the tickling?
Wer ist auf Fotos schöner?|Who looks better in photos?
Wer hält länger ohne Handy durch?|Who lasts longer without a phone?
Wer sammelt Dinge aus dem Hotel?|Who collects things from hotels?
Wer hat mehr offene Tabs im Browser?|Who has more open tabs in the browser?
Wer sagt „nur noch fünf Minuten“?|Who says “just five more minutes”?
Wer ist beim Spielen ehrgeiziger?|Who is more ambitious in games?
Wer würde ein Tier von der Strasse mitnehmen?|Who would bring home a stray animal?
Wer versteht mehr von Technik?|Who understands technology better?
Wer kann besser lügen?|Who is better at lying?
Wer umarmt zuerst am Flughafen?|Who hugs first at the airport?
Wer schreibt nach dem Auflegen gleich wieder?|Who texts again right after hanging up?
Wer mag den Winter lieber?|Who likes winter more?
Wer hätte mehr Angst auf einer Achterbahn?|Who would be more scared on a roller coaster?
Wer kauft Dinge, nur weil sie süss aussehen?|Who buys things just because they look cute?
Wer kann besser tanzen?|Who dances better?
Wer hat mehr Pläne für uns?|Who has more plans for us?
Wer würde für den anderen kochen lernen?|Who would learn to cook for the other one?
Wer vermisst den anderen lauter?|Who misses the other one more loudly?`)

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
Den ersten Kuss nochmals erleben / Das erste Treffen nochmals erleben|Relive the first kiss / Relive the first meeting
Fenster / Gang|Window / Aisle
Dusche / Badewanne|Shower / Bathtub
Suppe / Salat|Soup / Salad
Ketchup / Senf|Ketchup / Mustard
Herbst / Frühling|Autumn / Spring
Silber / Gold|Silver / Gold
Popcorn süss / Popcorn salzig|Sweet popcorn / Salty popcorn
Gedanken lesen / In der Zeit reisen|Read minds / Travel in time
Auto / Motorrad|Car / Motorbike
Drachen / Einhorn|Dragon / Unicorn
Komödie / Krimi|Comedy / Crime story
Händchen halten / Arm in Arm|Hold hands / Arm in arm
Sushi / Tacos|Sushi / Tacos
Mitternacht am Meer / Mittag im Wald|Midnight by the sea / Noon in the forest
Karaoke singen / Quizabend|Sing karaoke / Quiz night
Glatze / Pinke Haare|Bald / Pink hair
Immer zu warm / Immer zu kalt|Always too warm / Always too cold
Nur noch flüstern / Nur noch schreien|Only whisper / Only shout
Lange Nachrichten / Viele kurze Nachrichten|Long messages / Many short messages
Zwei Kinder / Zwei Katzen|Two children / Two cats
Sich verlaufen / Nach dem Weg fragen|Get lost / Ask for the way
Bauernhof / Hochhaus|Farm / Skyscraper
Pfannkuchen / Waffeln|Pancakes / Waffles
Tagebuch / Fotoalbum|Diary / Photo album
Berühmt sein / Reich sein|Be famous / Be rich
Eine Woche ohne Zucker / Eine Woche ohne Handy|A week without sugar / A week without a phone
Nordlichter sehen / Mit Delfinen schwimmen|See the northern lights / Swim with dolphins
Unter Sternen schlafen / Im Baumhaus schlafen|Sleep under the stars / Sleep in a tree house
Jeden Tag Pizza / Nie mehr Pizza|Pizza every day / No more pizza
Zu viel reden / Zu wenig reden|Talk too much / Talk too little
Halloween / Silvester|Halloween / New Year's Eve
Schminken lassen / Haare schneiden lassen|Let you do my make-up / Let you cut my hair
Tee am Kamin / Limonade am Pool|Tea by the fire / Lemonade by the pool
Alles auf einmal sagen / Warten, bis du fragst|Say everything at once / Wait until you ask
Fallschirmspringen / Tauchen|Skydiving / Diving
Das letzte Stück teilen / Das letzte Stück essen|Share the last piece / Eat the last piece
Altes Schloss / Modernes Haus|Old castle / Modern house
Musik beim Kochen / Ruhe beim Kochen|Music while cooking / Quiet while cooking
Streit sofort klären / Eine Nacht darüber schlafen|Settle a fight at once / Sleep on it
Bunt / Schwarz und Weiss|Colourful / Black and white
Partnerlook / Auf keinen Fall Partnerlook|Matching outfits / Never matching outfits
Zirkus / Zoo|Circus / Zoo
Heimlich schlau / Heimlich stark|Secretly clever / Secretly strong
Spontan losfahren / Ein Jahr vorfreuen|Leave on a whim / Look forward for a year
Oben im Bett / Unten im Bett|Top bunk / Bottom bunk
Erste Reihe / Letzte Reihe|Front row / Back row
Liebesfilm / Horrorfilm|Romantic film / Horror film
Heute Abend tanzen / Heute Abend kuscheln|Dance tonight / Cuddle tonight`)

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
Das erste Ding nach dem Aufwachen|The first thing after waking up
Etwas Blaues|Something blue
Ein Tier mit Flügeln|An animal with wings
Etwas im Badezimmer|Something in the bathroom
Eine Frucht|A fruit
Etwas, das nach Sommer riecht|Something that smells like summer
Ein Märchen|A fairy tale
Etwas, das man im Winter braucht|Something you need in winter
Eine Sportart|A sport
Etwas, das klebt|Something sticky
Ein Ort zum Küssen|A place to kiss
Etwas auf einer Pizza|Something on a pizza
Ein Wochentag|A day of the week
Etwas, das man nie leiht|Something you never lend
Ein Superheld|A superhero
Etwas im Koffer|Something in the suitcase
Ein Wetter|A kind of weather
Etwas, das man zerbricht|Something you break
Eine Zahl zwischen 1 und 10|A number between 1 and 10
Etwas Süsses|Something sweet
Ein Instrument zum Schlagen|An instrument you hit
Etwas auf dem Schreibtisch|Something on the desk
Ein Fahrzeug|A vehicle
Etwas, das nachts leuchtet|Something that glows at night
Eine Blume|A flower
Etwas, das man heimlich isst|Something you eat in secret
Ein Zimmer im Haus|A room in the house
Etwas, das man am Flughafen macht|Something you do at the airport
Ein Geräusch|A sound
Etwas Winziges|Something tiny
Ein Monat|A month
Etwas, das wir oft sagen|Something we often say
Ein Schulfach|A school subject
Etwas, das man teilt|Something you share
Ein Insekt|An insect
Etwas Teures|Something expensive
Ein Frühstück|A breakfast
Etwas, das man aufhängt|Something you hang up
Ein Traum von uns|A dream of ours
Etwas, das Kinder lieben|Something children love
Das Erste, was wir beim Wiedersehen tun|The first thing we do when we meet again`)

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
Schere|Scissors
Apfel|Apple
Auto|Car
Boot|Boat
Fernseher|Television
Frosch|Frog
Giraffe|Giraffe
Hai|Shark
Drache|Dragon
Eule|Owl
Fussball|Football
Gabel|Fork
Glocke|Bell
Hammer|Hammer
Hand|Hand
Igel|Hedgehog
Karotte|Carrot
Kirsche|Cherry
Krokodil|Crocodile
Lampe|Lamp
Maus|Mouse
Meerjungfrau|Mermaid
Nase|Nose
Ohr|Ear
Paket|Parcel
Pferd|Horse
Pirat|Pirate
Pyramide|Pyramid
Regen|Rain
Sanduhr|Hourglass
Schaf|Sheep
Schaukel|Swing
Schiff|Ship
Schmetterlingsnetz|Butterfly net
Schwert|Sword
Sofa|Sofa
Stern|Star
Stuhl|Chair
Teddybär|Teddy bear
Telefon|Telephone
Tomate|Tomato
Treppe|Stairs
Trommel|Drum
Vogel|Bird
Wolke|Cloud
Zahn|Tooth
Zahnbürste|Toothbrush
Zauberer|Wizard
Zitrone|Lemon
Ampel|Traffic light
Ananas|Pineapple
Auge|Eye
Besen|Broom
Biene|Bee
Blitz|Lightning
Buch|Book
Donut|Doughnut
Engel|Angel
Feuer|Fire
Fenster|Window
Qualle|Jellyfish`)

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
Etwas, das dich an deinem Schatz verrückt macht|Something about your love that drives you crazy
Ein Beruf|A job
Ein Land|A country
Dein Traum von letzter Nacht|Your dream from last night
Ein Sprichwort|A saying
Ein Tier, das du gern wärst|An animal you would like to be
Eine berühmte Person|A famous person
Dein perfekter Samstag|Your perfect Saturday
Ein Spiel aus der Kindheit|A game from childhood
Etwas, das dich nervt|Something that annoys you
Was du gerade am liebsten essen würdest|What you would love to eat right now
Euer erstes Treffen|Your first meeting
Eine Sportart|A sport
Etwas, das du deinem Schatz schenken willst|Something you want to give your love
Ein Buch|A book
Euer Leben in zehn Jahren|Your life in ten years
Ein Feiertag|A holiday
Ein Ort in deiner Stadt|A place in your town
Etwas, das du nur deinem Schatz erzählst|Something you only tell your love
Ein Videospiel|A video game
Wie du dich heute fühlst|How you feel today`)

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
Der Koch kam aus der Küche und sagte nur ein Wort zu uns.|The chef came out of the kitchen and said just one word to us.
Der Zug fuhr los, und wir waren die einzigen Menschen darin.|The train set off, and we were the only people on it.
Im Garten stand heute Morgen ein Zelt, das niemandem gehörte.|This morning there was a tent in the garden that belonged to nobody.
Auf unserem Hochzeitsfoto war eine Person zu viel.|There was one person too many in our wedding photo.
Der Kaffee schmeckte seltsam, und plötzlich konnten wir fliegen.|The coffee tasted strange, and suddenly we could fly.
Im Fundbüro lag etwas mit deinem Namen darauf.|At the lost property office there was something with your name on it.
Wir öffneten die Kiste auf dem Dachboden und hörten Musik.|We opened the box in the attic and heard music.
Eine Katze folgte uns durch die ganze Stadt.|A cat followed us through the whole city.
Der Aufzug hielt in einem Stockwerk, das es nicht gab.|The lift stopped at a floor that did not exist.
Eines Tages verschwand das Meer für genau zehn Minuten.|One day the sea disappeared for exactly ten minutes.
Unser Taxi fuhr nicht zum Bahnhof, sondern in den Wald.|Our taxi did not drive to the station but into the forest.
Im Schnee vor dem Haus waren Spuren, aber nur in eine Richtung.|There were tracks in the snow outside the house, but only in one direction.
Der König bat ausgerechnet uns um Hilfe.|The king asked us, of all people, for help.`)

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

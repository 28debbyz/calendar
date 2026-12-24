// The icons people can choose from: "emoji search words", grouped. Add your own lines freely.
const list = s => s.trim().split('\n').map(l => { const [e, ...w] = l.trim().split(' '); return [e, w.join(' ')]; });
export const ICONS = {
  'Performances': list(`
    🎭 theater drama play performance acting show
    🎬 film movie video shoot
    🎤 singing microphone karaoke open mic concert
    🎵 music song
    🎶 music choir songs
    🎼 orchestra score sheet music
    🎹 piano keyboard recital
    🎸 guitar band rock
    🎻 violin strings orchestra
    🎺 trumpet brass band jazz
    🎷 saxophone jazz band
    🥁 drums percussion band
    🪕 banjo folk
    🎧 headphones dj listening audio
    💃 dance dancing
    🕺 dance disco
    🩰 ballet dance
    🎪 circus tent festival
    🎩 magic hat show
    🎟️ tickets admission
    🎫 ticket
    🎙️ podcast radio recording
    🌟 star opening premiere
    🎥 camera filming recording
    📸 photo picture day
    👗 costume dress fitting
    💡 lighting idea`),
  'Activities': list(`
    🎨 art painting craft
    🖍️ drawing coloring kids
    🧶 knitting yarn craft
    🧵 sewing thread craft
    🏺 pottery ceramics
    🧩 puzzle games
    ♟️ chess board games
    🎲 dice board games game night
    🎮 video games gaming
    🃏 cards card games
    🎯 darts goal target
    🎳 bowling
    🏕️ camping camp
    🥾 hiking walk trail
    🚴 cycling bike ride
    🏊 swimming pool swim
    🧗 climbing
    🛶 canoe kayak
    🎣 fishing
    ⛸️ ice skating
    🎿 skiing snow
    🛹 skateboard
    🛝 playground park kids
    🎢 theme park rides
    🖼️ museum gallery exhibition
    📚 reading books library book club
    🌱 gardening plants
    🍳 cooking class
    🧁 baking bake sale cupcakes
    🧘 yoga meditation
    🔭 stargazing astronomy
    🤹 juggling workshop`),
  'Sports': list(`
    ⚽ soccer football match
    🏀 basketball
    🏈 american football
    ⚾ baseball
    🥎 softball
    🎾 tennis
    🏐 volleyball
    🏉 rugby
    🏓 table tennis ping pong
    🏸 badminton
    🏒 hockey
    🏏 cricket
    🥍 lacrosse
    ⛳ golf
    🏃 running race track run
    🏋️ gym workout weights
    🤸 gymnastics cartwheel
    🥋 martial arts karate judo
    🥊 boxing
    🤺 fencing
    🏹 archery
    🏇 horse riding
    🏄 surfing
    🚣 rowing
    🏅 medal
    🏆 trophy final tournament championship
    🥇 first gold winner
    📣 cheer pep rally announcement`),
  'Meetings and work': list(`
    👥 group team meeting people
    🤝 partner handshake meeting agreement
    💬 chat discussion talk
    🗣️ speech talk speaking debate
    📞 phone call
    💻 computer online video call
    📊 report presentation chart
    📈 growth results
    📋 planning list agenda clipboard
    📝 notes writing exam form
    ✅ done check task
    📌 pin important
    📎 paperclip attachment
    📁 folder files
    📧 email send
    📦 delivery package shipping
    🖨️ print printer
    💼 business work briefcase interview
    🏢 office building
    🛠️ repair maintenance tools
    🔧 fix repair
    🧹 cleaning tidy
    💰 money payment budget
    🧾 receipt bill invoice
    🗳️ vote election
    ⏰ alarm reminder deadline
    ⏳ waiting deadline time
    ⚠️ warning important
    ❗ urgent important
    🔔 bell reminder
    🔑 key opening access`),
  'School': list(`
    🏫 school building
    🎓 graduation
    🎒 backpack first day school
    ✏️ pencil homework test
    📖 study book reading
    📐 math geometry
    🧮 math counting
    🔬 science lab
    🧪 chemistry science experiment
    🧬 biology dna
    🤖 robotics robot
    ⌨️ coding programming
    🌍 geography world earth day
    🏛️ history civics
    🚌 bus field trip
    🍎 teacher apple snack
    🧠 quiz brain trivia`),
  'Celebrations': list(`
    🎉 party celebration
    🥳 party birthday
    🎂 birthday cake
    🎁 gift present
    🎈 balloon party
    🎊 confetti celebration
    🎆 fireworks new year fourth july
    🥂 toast wedding anniversary
    💍 engagement wedding ring
    💒 wedding
    👶 baby shower
    🍼 baby
    ❤️ love heart
    💐 flowers bouquet mothers day
    🌹 rose valentines
    🎄 christmas tree
    🎅 santa christmas
    🕎 hanukkah menorah
    🕯️ candle memorial vigil
    🪔 diwali lamp
    🌙 ramadan eid moon night
    🧧 lunar new year red envelope
    🐉 dragon lunar new year
    🐣 easter chick
    🥚 easter egg
    🎃 halloween pumpkin
    👻 halloween ghost
    🦃 thanksgiving turkey
    ☘️ st patricks day shamrock
    🏳️‍🌈 pride rainbow
    🇺🇸 usa flag independence memorial day`),
  'Food': list(`
    🍽️ dinner meal restaurant
    🍕 pizza
    🍔 burger lunch
    🌮 taco
    🥪 sandwich lunch
    🍜 noodles ramen
    🍣 sushi
    🍝 pasta potluck
    🥗 salad healthy
    🍖 barbecue bbq grill
    🥞 breakfast pancakes brunch
    🥐 breakfast bakery
    🍩 donuts
    🍪 cookies
    🍦 ice cream
    🍿 popcorn movie night
    ☕ coffee
    🍵 tea
    🍻 drinks happy hour
    🧃 juice snack
    🛒 groceries shopping
    🧺 picnic laundry`),
  'Travel and places': list(`
    ✈️ flight plane trip travel
    🚗 car drive road trip
    🚆 train
    🚢 ship cruise
    🚕 taxi pickup
    🧳 luggage packing trip
    🗺️ map tour
    🏨 hotel
    🏖️ beach vacation
    🏔️ mountain
    🏠 home house open house
    🏥 hospital
    ⛪ church service
    🕌 mosque
    🕍 synagogue
    🛕 temple
    🏟️ stadium
    🌳 park nature trees
    🅿️ parking`),
  'Health and home': list(`
    🩺 doctor appointment checkup
    🦷 dentist teeth
    💊 medicine pills
    💉 vaccine shot
    👓 eye glasses optometrist
    💇 haircut salon
    🛌 rest sleep
    💧 water drink
    🐶 dog pet walk
    🐱 cat pet
    🐾 vet pet
    🪴 water plants
    🗑️ trash bins garbage
    ♻️ recycling
    🚿 shower plumbing
    👕 laundry clothes uniform
    🚑 first aid emergency
    🩸 blood drive donation
    🙏 prayer thanks`),
  'Weather and symbols': list(`
    ☀️ sun summer sunny
    🌧️ rain
    ⛈️ storm
    ❄️ snow winter
    ☃️ snowman winter
    🍂 fall autumn leaves
    🌸 spring blossom
    🌈 rainbow
    ⭐ star favorite
    🔥 fire hot fire drill
    ⚡ power energy
    🚀 launch rocket
    🚫 closed cancelled no
    🔒 locked closed private
    ❓ question
    ➕ plus extra
    🔴 red circle
    🟠 orange circle
    🟡 yellow circle
    🟢 green circle
    🔵 blue circle
    🟣 purple circle`)
};

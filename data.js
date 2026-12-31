/*
 * Original synthetic demo catalog. Areas are real Visakhapatnam place names.
 * Venues, fees (INR per month), distance from town centre (km), schedules and
 * accessibility features are fictional. All listed slots apply on every listed day.
 */
function venue(name, sport, fee, area, km, days, slots, access, beginner) {
  return { name, sport, fee, area, km, days, slots, access, beginner };
}

const VENUES = [
  venue("Ace Badminton Club", "Badminton", 800, "Dwaraka Nagar", 1.2, "Mon, Wed, Fri",
    ["morning", "evening"], ["wheelchair", "accessible-toilet", "parking"], true),
  venue("Shuttle Grove", "Badminton", 550, "MVP Colony", 5.4, "Tue, Thu, Sat",
    ["evening"], ["wheelchair", "parking"], true),
  venue("Bluebird Courts", "Badminton", 1400, "Siripuram", 3.1, "Mon to Fri",
    ["afternoon", "evening"], ["parking"], false),
  venue("Netplay Academy", "Badminton", 950, "Gajuwaka", 13.4, "Sat, Sun",
    ["morning", "afternoon"], ["wheelchair", "accessible-toilet"], true),
  venue("Rally Point", "Badminton", 1800, "Madhurawada", 15.5, "Mon to Sat",
    ["morning", "evening"], ["wheelchair", "accessible-toilet", "parking"], false),

  venue("Kickoff Football Turf", "Football", 600, "Siripuram", 2.1, "Tue, Thu, Sat",
    ["evening"], ["wheelchair", "parking"], true),
  venue("Harbour United", "Football", 0, "Gajuwaka", 12.3, "Sat, Sun",
    ["morning"], ["accessible-toilet", "parking"], true),
  venue("Coastal Strikers", "Football", 1200, "Beach Road", 4.7, "Mon to Fri",
    ["morning", "evening"], ["wheelchair", "accessible-toilet", "parking"], false),
  venue("Grassroots FC", "Football", 450, "MVP Colony", 5.7, "Wed, Fri, Sun",
    ["afternoon", "evening"], ["parking"], true),
  venue("Hillview Football", "Football", 950, "Madhurawada", 14.8, "Mon, Wed, Fri",
    ["morning", "evening"], ["wheelchair", "accessible-toilet"], true),

  venue("AquaWave Swim Club", "Swimming", 1200, "Beach Road", 2.9, "Mon to Sat",
    ["morning", "evening"], ["wheelchair", "accessible-toilet", "parking"], true),
  venue("Blue Lane Pool", "Swimming", 750, "MVP Colony", 5.9, "Tue to Sun",
    ["morning", "afternoon"], ["wheelchair", "accessible-toilet"], true),
  venue("Dolphin Swim School", "Swimming", 600, "Gajuwaka", 11.6, "Wed, Sat, Sun",
    ["evening"], ["parking"], true),
  venue("East Bay Aquatics", "Swimming", 1700, "Siripuram", 3.9, "Mon, Wed, Fri",
    ["afternoon", "evening"], ["wheelchair", "parking"], false),
  venue("Tidal Swim Centre", "Swimming", 2200, "Madhurawada", 16.2, "Sat, Sun",
    ["morning"], ["wheelchair", "accessible-toilet", "parking"], true),

  venue("Hoop House", "Basketball", 450, "Dwaraka Nagar", 1.7, "Mon, Wed, Fri",
    ["evening"], ["wheelchair"], false),
  venue("Palm Street Hoops", "Basketball", 0, "MVP Colony", 6.1, "Sat, Sun",
    ["morning", "evening"], ["wheelchair", "accessible-toilet", "parking"], true),
  venue("Courtside Academy", "Basketball", 950, "Beach Road", 4.2, "Mon to Fri",
    ["evening"], ["wheelchair", "parking"], true),
  venue("Jump Ball Club", "Basketball", 700, "Gajuwaka", 13, "Tue, Thu, Sat",
    ["afternoon", "evening"], ["accessible-toilet"], true),
  venue("Fastbreak Arena", "Basketball", 1500, "Siripuram", 3.8, "Tue to Sun",
    ["morning"], ["parking"], false),

  venue("Century Cricket Nets", "Cricket", 850, "Siripuram", 3.5, "Mon to Sat",
    ["morning", "evening"], ["wheelchair", "parking"], true),
  venue("Bay Oval", "Cricket", 350, "Beach Road", 4.1, "Sat, Sun",
    ["morning"], ["parking"], true),
  venue("Cover Drive Club", "Cricket", 1350, "MVP Colony", 5.2, "Tue to Sat",
    ["afternoon"], ["wheelchair", "accessible-toilet"], false),
  venue("Boundary Park", "Cricket", 500, "Madhurawada", 17.2, "Mon, Wed, Fri",
    ["evening"], [], true),
  venue("Southern Stars", "Cricket", 1900, "Gajuwaka", 14, "Mon to Fri",
    ["morning", "evening"], ["accessible-toilet", "parking"], false),

  venue("Topspin Tennis", "Tennis", 1000, "Beach Road", 3.6, "Tue, Thu, Sun",
    ["morning", "evening"], ["wheelchair", "accessible-toilet", "parking"], true),
  venue("Baseline Tennis", "Tennis", 1600, "Dwaraka Nagar", 1.5, "Mon to Sat",
    ["morning"], ["wheelchair", "parking"], false),
  venue("Sunset Racquets", "Tennis", 700, "MVP Colony", 6.4, "Mon, Wed, Fri",
    ["evening"], ["parking"], true),
  venue("Lighthouse Tennis", "Tennis", 1250, "Madhurawada", 15.8, "Sat, Sun",
    ["afternoon"], ["wheelchair", "accessible-toilet"], true),
  venue("Spin Serve Academy", "Tennis", 2400, "Siripuram", 3.3, "Tue to Sat",
    ["morning", "evening"], ["wheelchair", "accessible-toilet", "parking"], false)
];

// Synthetic expansion: four illustrative programs per additional discipline.
const EXTRA_SPORTS = ["Rugby","Archery","Shooting","Running","Volleyball","Table Tennis","Hockey","Golf","Boxing","Kabaddi","Yoga","Cycling","Athletics","Chess","Squash","Pickleball","Skating","Wrestling","Judo","Karate","Taekwondo","Fencing","Gymnastics","Weightlifting","Powerlifting","Rowing","Canoeing","Kayaking","Sailing","Surfing","Handball","Netball","Baseball","Softball","Sepak Takraw","Kho Kho","Billiards","Snooker","Darts","Climbing","Triathlon","Equestrian","Ultimate Frisbee","Disc Golf"];
const demoAreas = [["Dwaraka Nagar",1.5],["MVP Colony",5.5],["Siripuram",3.5],["Gajuwaka",13],["Madhurawada",16],["Beach Road",4]];
EXTRA_SPORTS.forEach((sport,i) => {
  ["Community Sessions","Beginner Club","Training Centre","Weekend Program"].forEach((label,j) => {
    const [area,km] = demoAreas[(i+j)%demoAreas.length];
    const fee = j===0 && i%4===0 && !["Shooting","Equestrian"].includes(sport) ? 0 : [400,750,1200,900][j]+(i%5)*100;
    VENUES.push(venue("Demo "+sport+" "+label,sport,fee,area,km,["Sat, Sun","Mon, Wed, Fri","Tue, Thu, Sat","Sat, Sun"][j],[["morning"],["evening"],["afternoon","evening"],["morning","afternoon"]][j],[["parking"],["wheelchair","parking"],["wheelchair","accessible-toilet","parking"],["accessible-toilet"]][j],j!==2));
  });
});

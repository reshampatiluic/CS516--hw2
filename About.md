My primary design decisions focused on moving away from the misleading characteristics of the original black hat visualization. For the map, I normalized the gun death data by state population to show the rate per 100,000 people, which provides a more accurate and ethical comparison between states of different sizes. I also used a colorblind-friendly d3.interpolateGreens palette. 
For the city data, I corrected the misleading visual encoding by scaling the circle markers based on area rather than radius , and for extra credit, I normalized this data by city population as well. All of these data transformations are explained in the tooltips, titles, and legends to maintain transparency.
For the bottom plot, I chose a bar chart to represent a gender-based analysis of the data, as a bar chart is a clear and effective way to compare categorical data. The original scatter plot was intentionally inappropriate and cluttered, so this new design offers a more useful and truthful view of the dataset.

DATA AND CODE SOURCES:

City population data from: https://www.worldometers.info/population/largest-cities-in-the-us/
Code Inspiration: I used the provided support code repository, written by Andrew Wentzel. I also drew inspiration from the D3 documentation for selections, joining data, and color palettes.
State map: https://eric.clst.org/tech/usgeojson/
Original state population: US Census 
https://www.census.gov/data/tables/time-series/demo/popest/2010s-state-total.html
Original Slate gun violence dataset:
https://www.slate.com/articles/news_and_politics/crime/2012/12/gun_death_tally_every_american_gun_death_since_newtown_sandy_hook_shooting.html   

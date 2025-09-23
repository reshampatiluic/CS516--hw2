import React, {useEffect, useRef,useMemo} from 'react';
import useSVGCanvas from './useSVGCanvas.js';
import * as d3 from 'd3';

//change the code below to modify the bottom plot view
export default function WhiteHatStats(props){
    //this is a generic component for plotting a d3 plot
    const d3Container = useRef(null);
    //this automatically constructs an svg canvas the size of the parent container (height and width)
    //tTip automatically attaches a div of the class 'tooltip' if it doesn't already exist
    //this will automatically resize when the window changes so passing svg to a useeffect will re-trigger
    const [svg, height, width, tTip] = useSVGCanvas(d3Container);

    const margin = 50;
    
    // Add a lookup table to map full state names to abbreviations
    const stateAbbreviations = {
      'Alabama': 'AL', 'Alaska': 'AK', 'Arizona': 'AZ', 'Arkansas': 'AR', 'California': 'CA',
      'Colorado': 'CO', 'Connecticut': 'CT', 'Delaware': 'DE', 'District of Columbia': 'DC', 'Florida': 'FL', 'Georgia': 'GA',
      'Hawaii': 'HI', 'Idaho': 'ID', 'Illinois': 'IL', 'Indiana': 'IN', 'Iowa': 'IA',
      'Kansas': 'KS', 'Kentucky': 'KY', 'Louisiana': 'LA', 'Maine': 'ME', 'Maryland': 'MD',
      'Massachusetts': 'MA', 'Michigan': 'MI', 'Minnesota': 'MN', 'Mississippi': 'MS', 'Missouri': 'MO',
      'Montana': 'MT', 'Nebraska': 'NE', 'Nevada': 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ',
      'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', 'Ohio': 'OH',
      'Oklahoma': 'OK', 'Oregon': 'OR', 'PA': 'Pennsylvania', 'Rhode Island': 'RI', 'South Carolina': 'SC',
      'South Dakota': 'SD', 'Tennessee': 'TN', 'Texas': 'TX', 'Utah': 'UT', 'Vermont': 'VT',
      'Virginia': 'VA', 'Washington': 'WA', 'West Virginia': 'WV', 'Wisconsin': 'WI', 'Wyoming': 'WY',
    };

    // TODO: A more truthful or insightful representation of the dataset. This other representation could be a histogram, a stacked bar chart, etc.
    // This loop updates when the props.data changes or the window re-sizes
    // we can edit it to also use props.brushedState if you want to use linking
    useEffect(()=>{
        // Wait until the data loads
        if(svg === undefined || props.data === undefined){ return }

        let plotData;
        let mainTitle;
        let deathsText;
        
        // Check if a state has been zoomed in on
        if (props.zoomedState) {
            // Get the abbreviation for the selected state
            const stateAbbr = stateAbbreviations[props.zoomedState];
            // Find the state data using the abbreviation
            const stateData = stateAbbr ? props.data.states.find(d => d.abreviation === stateAbbr) : undefined;
            
            if (stateData) {
                // Calculate female deaths for the single state
                const maleDeaths = stateData.male_count;
                const totalDeaths = stateData.count;
                const femaleDeaths = totalDeaths - maleDeaths;
                
                plotData = [
                    { gender: "Male", deaths: maleDeaths },
                    { gender: "Female", deaths: femaleDeaths }
                ];
                mainTitle = `Gun Deaths by Gender`;
                deathsText = `for ${props.zoomedState}: Male: ${maleDeaths}, Female: ${femaleDeaths}`;
            } else {
                // Handle case where state data is not found
                plotData = [];
                deathsText = `Data for ${props.zoomedState} not available`;
            }
        } else {
            // If no state is selected, show the total for the U.S.
            let maleDeaths = 0;
            let femaleDeaths = 0;
            for(let state of props.data.states){
                maleDeaths += state.male_count;
                femaleDeaths += state.count - state.male_count;
            }

            plotData = [
                { gender: "Male", deaths: maleDeaths },
                { gender: "Female", deaths: femaleDeaths }
            ];
            mainTitle = 'Total Gun Deaths by Gender';
            deathsText = `for U.S.: Male: ${maleDeaths}, Female: ${femaleDeaths}`;
        }
        
        // If plotData is not set (e.g., no state selected initially or no data found), return early.
        if (!plotData || plotData.length === 0) {
            svg.selectAll('*').remove();
            svg.append('text')
                .attr('x', width / 2)
                .attr('y', height / 2)
                .attr('text-anchor', 'middle')
                .text('Data not available');
            return;
        }

        // Create scales for a bar chart
        let xScale = d3.scaleBand()
            .domain(plotData.map(d => d.gender))
            .range([margin, width - margin])
            .padding(0.4);

        let yScale = d3.scaleLinear()
            .domain([0, d3.max(plotData, d => d.deaths)])
            .range([height - margin, margin]);


        // Remove previous drawings
        svg.selectAll('.bar').remove();
        svg.selectAll('.label').remove();
        svg.selectAll('.axis').remove();
        svg.selectAll('.chart-title').remove();
        svg.selectAll('.chart-subtitle').remove();
        svg.selectAll('.disclaimer').remove();
        svg.selectAll('.regressionLine').remove();

        // Draw the bars
        svg.selectAll('.bar')
            .data(plotData)
            .enter().append('rect')
            .attr('class', 'bar')
            .attr('x', d => xScale(d.gender))
            .attr('y', d => yScale(d.deaths))
            .attr('width', xScale.bandwidth())
            .attr('height', d => height - margin - yScale(d.deaths))
            .attr('fill', 'steelblue')
            .on('mouseover', (e, d) => {
                let string = d.gender + "</br>"
                    + "Deaths: " + d.deaths;
                props.ToolTip.moveTTipEvent(tTip, e);
                tTip.html(string);
            })
            .on('mousemove', (e) => {
                props.ToolTip.moveTTipEvent(tTip, e);
            })
            .on('mouseout', () => {
                props.ToolTip.hideTTip(tTip);
            });
           
        // Add axes
        const xAxis = d3.axisBottom(xScale);
        const yAxis = d3.axisLeft(yScale);

        svg.append('g')
            .attr('class', 'axis')
            .attr('transform', `translate(0, ${height - margin})`)
            .call(xAxis);

        svg.append('g')
            .attr('class', 'axis')
            .attr('transform', `translate(${margin}, 0)`)
            .call(yAxis);

        // Add a clear, non-misleading title
        svg.append('text')
            .attr('class', 'chart-title')
            .attr('x', width / 2)
            .attr('y', margin / 2)
            .attr('text-anchor', 'middle')
            .attr('font-size', '16px')
            .attr('font-weight', 'bold')
            .text(mainTitle);

        // Add subtitle with death distribution
        svg.append('text')
            .attr('class', 'chart-subtitle')
            .attr('x', width / 2)
            .attr('y', margin / 2 + 20)
            .attr('text-anchor', 'middle')
            .attr('font-size', '12px')
            .attr('fill', '#666')
            .text(deathsText);

        // Add axis labels
        svg.append('text')
            .attr('transform', `translate(${width/2}, ${height - margin/2 + 20})`)
            .style('text-anchor', 'middle')
            .text('Gender');
        
        svg.append('text')
            .attr('transform', 'rotate(-90)')
            .attr('y', margin / 2 - 30)
            .attr('x', -(height / 2))
            .style('text-anchor', 'middle')
            .text('Number of Deaths');

    },[props.data,svg, props.zoomedState]);

    return (
        <div
            className={"d3-component"}
            style={{'height':'99%','width':'99%'}}
            ref={d3Container}
        ></div>
    );
}
//END of TODO #1.
 
const drawingDifficulty = {
    'IL': 9,
    'AL': 2,
    'AK': 1,
    'AR': 3,
    'CA': 9.51,
    'CO': 0,
    'DE': 3.1,
    'DC': 1.3,
    'FL': 8.9,
    'GA': 3.9,
    'HI': 4.5,
    'ID': 4,
    'IN': 4.3,
    'IA': 4.1,
    'KS': 1.6,
    'KY': 7,
    'LA': 6.5,
    'MN': 2.1,
    'MO': 5.5,
    'ME': 7.44,
    'MD': 10,
    'MA': 6.8,
    'MI': 9.7,
    'MN': 5.1,
    'MS': 3.8,
    'MT': 1.4,
    'NE': 1.9,
    'NV': .5,
    'NH': 3.7,
    'NJ': 9.1,
    'NM': .2,
    'NY': 8.7,
    'NC': 8.5,
    'ND': 2.3,
    'OH': 5.8,
    'OK': 6.05,
    'OR': 4.7,
    'PA': 4.01,
    'RI': 8.4,
    'SC': 7.1,
    'SD': .9,
    'TN': 3.333333,
    'TX': 8.1,
    'UT': 2.8,
    'VT': 2.6,
    'VA': 8.2,
    'WA': 9.2,
    'WV': 7.9,
    'WY': 0,
}
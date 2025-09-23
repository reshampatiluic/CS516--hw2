import React, {useRef,useMemo} from 'react';
import useSVGCanvas from './useSVGCanvas.js';
import * as d3 from 'd3';

export default function Whitehat(props){
    //this is a generic component for plotting a d3 plot
    const d3Container = useRef(null);
    //this automatically constructs an svg canvas the size of the parent container (height and width)
    //tTip automatically attaches a div of the class 'tooltip' if it doesn't already exist
    //this will automatically resize when the window changes so passing svg to a useeffect will re-trigger
    const [svg, height, width, tTip] = useSVGCanvas(d3Container);
    var isZoomed = false;

    //TODO: change the line below to change the size of the white-hat maximum bubble size
    // Changed this to use a d3.scaleSqrt to map area, not radius
    const maxRadius = width/100;

    //albers usa projection puts alaska in the corner
    //this automatically convert latitude and longitude to coordinates on the svg canvas
    const projection = d3.geoAlbersUsa()
        .translate([width/2,height/2]);

    //set up the path generator to draw the states
    const geoGenerator = d3.geoPath().projection(projection);

    //we need to use this function to convert state names into ids so we can select individual states by name using javascript selectors
    //since spaces makes it not work correctly
    function cleanString(string){
        return string.replace(' ','_').replace(' ','_')
    }
    
    //This is the main loop that renders the code once the data loads
    const mapGroupSelection = useMemo(()=>{
        //wait until the svg is rendered and data is loaded
        if(svg !== undefined & props.map !== undefined & props.data !== undefined){

            const stateData = props.data.states;

            // Whitehat Change: Return an object with both count and population
            function getStateInfo(d) {
                return { count: d.count, population: d.population };
            }

            // Whitehat Change: Get a normalized value for color encoding
            const getEncodedFeature = d => (getStateInfo(d).count / getStateInfo(d).population) * 100000;

            //this section of code sets up the colormap
            const stateValues = Object.values(stateData).map(getEncodedFeature);
            const [stateMin,stateMax] = d3.extent(stateValues);

            //color map scale, scales numbers to a smaller range to use with a d3 color scale
            const stateScale = d3.scaleLinear()
                .domain([stateMin,stateMax])
                .range([0.2,1]); // Changed range to make colors darker

            // Whitehat Change: Use a blue color scheme for quantitative data
            const colorMap = d3.interpolateGreens;

            //this set of functions extracts the features given the state name from the geojson
            function getStateVal(name){
                let stateName = cleanString(name);
                let entry = stateData.find(d=>d.state===stateName);
                if(entry === undefined){
                    return 0;
                }
                let normalizedValue = (entry.count / entry.population) * 100000;
                return stateScale(normalizedValue);
            }

            function getStateColor(d){
                return colorMap(getStateVal(d.properties.NAME));
            }

            //clear earlier drawings
            svg.selectAll('g').remove();

            // Whitehat Change: Add tooltip code for states to show both raw and normalized values
            let mapGroup = svg.append('g').attr('class','mapbox');
            mapGroup.selectAll('path').filter('.state')
                .data(props.map.features).enter()
                .append('path').attr('class','state')
                .attr('id',d=> cleanString(d.properties.NAME))
                .attr('d',geoGenerator)
                .attr('fill',getStateColor)
                .attr('stroke','black')
                .attr('stroke-width',.1)
                .on('mouseover',(e,d)=>{
                    let stateName = cleanString(d.properties.NAME);
                    if(props.brushedState !== stateName){
                        props.setBrushedState(stateName);
                    }
                    let stateInfo = stateData.find(s => s.state === stateName);
                    let count = stateInfo ? stateInfo.count : 0;
                    let population = stateInfo ? stateInfo.population : 0;
                    let normalizedValue = (count / population) * 100000;
                    let text = d.properties.NAME + '</br>'
                        + 'Gun Deaths: ' + count + '</br>'
                        + 'Normalized (per 100k): ' + normalizedValue.toFixed(2);
                    tTip.html(text);
                }).on('mousemove',(e)=>{
                    props.ToolTip.moveTTipEvent(tTip,e);
                }).on('mouseout',(e,d)=>{
                    props.setBrushedState();
                    props.ToolTip.hideTTip(tTip);
                });


            // Reverting to the original city visualization approach
            const cityData = props.data.cities
            const cityMax = d3.max(cityData.map(d=>d.count));
            const cityScale = d3.scaleSqrt()
                .domain([0,cityMax])
                .range([0,maxRadius]);

            mapGroup.selectAll('.city').remove();

            mapGroup.selectAll('.city')
                .data(cityData).enter()
                .append('circle').attr('class','city')
                .attr('id',d=>d.key)
                .attr('cx',d=> projection([d.lng,d.lat])[0])
                .attr('cy',d=> projection([d.lng,d.lat])[1])
                .attr('r',d=>cityScale(d.count))
                .attr('fill','gray')
                .attr('opacity',.5)
                .on('mouseover',(e,d)=>{
                    let text = d.key + '</br>'
                        + 'Gun Deaths: ' + d.count;
                    tTip.html(text);
                }).on('mousemove',(e)=>{
                    props.ToolTip.moveTTipEvent(tTip,e);
                }).on('mouseout',()=>{
                    props.ToolTip.hideTTip(tTip);
                });

            // Whitehat Change: Draw a color legend for normalized values
            function drawLegend(){
                let bounds = mapGroup.node().getBBox();
                const barHeight = Math.min(height/10,40);
                
                let legendX = bounds.x + 10 + bounds.width;
                const barWidth = Math.min((width - legendX)/3,40);
                const fontHeight = Math.min(barWidth/2,16);
                let legendY = bounds.y + 2*fontHeight;
                
                let colorLData = [];
                for(let ratio of [0.1,.2,.3,.4,.5,.6,.7,.8,.9,.99]){
                    let val = (1-ratio)*stateMin + ratio*stateMax;
                    let scaledVal = stateScale(val);
                    let color = colorMap(scaledVal);
                    let entry = {
                        'x': legendX,
                        'y': legendY,
                        'value': val,
                        'color':color,
                    }
                    entry.text = (entry.value).toFixed(2);
            
                    colorLData.push(entry);
                    legendY += barHeight;
                }
    
                svg.selectAll('.legendRect').remove();
                svg.selectAll('.legendRect')
                    .data(colorLData).enter()
                    .append('rect').attr('class','legendRect')
                    .attr('x',d=>d.x)
                    .attr('y',d=>d.y)
                    .attr('fill',d=>d.color)
                    .attr('height',barHeight)
                    .attr('width',barWidth);
    
                svg.selectAll('.legendText').remove();
                // FIX: Corrected legend text alignment
                svg.selectAll('.legendText')
                    .data(colorLData).enter()
                    .append('text').attr('class','legendText')
                    .attr('x',d=>d.x+barWidth+5)
                    .attr('y',d=>d.y + barHeight/2)
                    .attr('dominant-baseline','middle')
                    .attr('font-size',fontHeight)
                    .text(d=>d.text);
                
                // Add the title separately to avoid conflicts with the data join
                svg.append('text')
                    .attr('x', legendX + barWidth + 5)
                    .attr('y', bounds.y + fontHeight)
                    .attr('font-size', 1.2 * fontHeight)
                    .attr('font-weight', 'bold')
                    .attr('dominant-baseline', 'middle')
                    .text('Gun Deaths (per 100k)');

            }

            drawLegend();
            return mapGroup
        }
    },[svg,props.map,props.data])

    //This adds zooming. Triggers whenever the function above finishes
    useMemo(()=>{
        if(mapGroupSelection === undefined){ return }
        
        //set up zooming
        function zoomed(event) {
            const {transform} = event;
            mapGroupSelection
                .attr("transform", transform)
               .attr("stroke-width", 1 / transform.k);
        }

        const zoom = d3.zoom()
            .on("zoom", zoomed);

        function clicked(event, d) {
            event.stopPropagation();
            if(isZoomed){
                mapGroupSelection.transition().duration(300).call(
                    zoom.transform,
                    d3.zoomIdentity.translate(0,0),
                    d3.pointer(event,svg.node())
                )
                    
            }
            else{
                //get bounds of path from map
                const [[x0, y0], [x1, y1]] = geoGenerator.bounds(d);
                //zoom to bounds
                mapGroupSelection.transition().duration(750).call(
                    zoom.transform,
                    d3.zoomIdentity
                    .translate(width / 2, height / 2)
                    .scale(Math.min(8, 0.9 / Math.max((x1 - x0) / width, (y1 - y0) / height)))
                    .translate(-(x0 + x1) / 2, -(y0 + y1) / 2),
                    d3.pointer(event, svg.node())
                );
            }
            //sets the zoomed state property in the main app when we click on something
            //if we are zoomed in, unzoom instead
            isZoomed = !isZoomed;
            if(isZoomed){
                props.setZoomedState(d.properties.NAME);
            } else{
                props.setZoomedState(undefined);
            }
        }
        

        mapGroupSelection.selectAll('.state')
            .attr('cursor','pointer')//so we know the states are clickable
            .on('click',clicked);

    },[mapGroupSelection]);

    useMemo(()=>{
        if(mapGroupSelection !== undefined){
            const isBrushed = props.brushedState !== undefined;
            mapGroupSelection.selectAll('.state')
                .attr('opacity',isBrushed? .4:.8)
                .attr('strokeWidth',isBrushed? 1:2);
            if(isBrushed){
                mapGroupSelection.select('#'+props.brushedState)
                    .attr('opacity',1)
                    .attr('strokeWidth',3);
            }
        }
    },[mapGroupSelection,props.brushedState]);
    
    return (
        <div
            className={"d3-component"}
            style={{'height':'99%','width':'99%'}}
            ref={d3Container}
        ></div>
    );
}
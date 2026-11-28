/** Original, elementary practice fixtures. Not authentic CAT questions or a calibrated difficulty bank. */
export type ReasoningFixture={content:string;solution:string;answer:string;options:string[]};
function numeric(content:string,answer:number,solution:string):ReasoningFixture{
  return {content,answer:String(answer),solution,options:[answer,answer+1,answer+2,answer+3].map(String)};
}
export function reasoningSet(topic:string,index:number){
  const a=20+index,b=12+2*index,c=7+index%5,d=3+index%4;
  return {title:`${topic} — original case ${index}`,description:`In case ${index}, a survey records ${a} members of group A and ${b} members of group B. Exactly ${c} members belong to both groups, and ${d} belong to neither. Every respondent is counted once in the survey total. The groups are not mutually exclusive.`,a,b,c,d};
}
export function reasoningFixture(topic:string,index:number,question:number):ReasoningFixture{
  const {a,b,c,d}=reasoningSet(topic,index);
  const prefix=`Case ${index} (${topic}): `;
  const items:[string,number,string][]=[
    ["How many respondents belong only to A?",a-c,`Subtract the intersection: ${a} − ${c} = ${a-c}.`],
    ["How many belong only to B?",b-c,`Subtract the intersection: ${b} − ${c} = ${b-c}.`],
    ["How many belong to at least one group?",a+b-c,`Use inclusion–exclusion: ${a} + ${b} − ${c} = ${a+b-c}.`],
    ["How many respondents took the survey?",a+b-c+d,`Union plus neither: ${a} + ${b} − ${c} + ${d} = ${a+b-c+d}.`],
    ["How many belong to exactly one group?",a+b-2*c,`Remove the overlap twice: ${a} + ${b} − 2 × ${c} = ${a+b-2*c}.`],
    ["How many do not belong to A?",b-c+d,`B only plus neither: ${b} − ${c} + ${d} = ${b-c+d}.`],
    ["How many do not belong to B?",a-c+d,`A only plus neither: ${a} − ${c} + ${d} = ${a-c+d}.`],
    ["How many belong to both groups or neither?",c+d,`The two categories are disjoint: ${c} + ${d} = ${c+d}.`],
    ["By how many does membership of A differ from membership of B?",Math.abs(a-b),`Absolute difference: |${a} − ${b}| = ${Math.abs(a-b)}.`],
    ["Enter the total number belonging to exactly one group or neither.",a+b-2*c+d,`Add A only, B only and neither: ${a-c} + ${b-c} + ${d} = ${a+b-2*c+d}.`],
  ];
  const [content,answer,solution]=items[(question-1)%10];
  return numeric(prefix+content,answer,solution);
}
const themes:Record<string,string>={"Science & Technology RC":"a prototype sensor","History & Culture RC":"an archive catalogue","Philosophy RC":"a public reasoning workshop","Economics RC":"a savings programme","Para Summary":"a library service","Para Jumbles":"a library service","Odd One Out":"a library service"};
export function readingPassage(topic:string,index:number){
  const subject=themes[topic]??"a community project",first=10+index,second=first+5,third=second+2;
  return {title:`${topic} — original study ${index}`,content:`A fictional research group evaluated ${subject} in trial ${index}. The team recorded ${first} participants in the first phase, ${second} in the second phase and ${third} in the third phase. Recruitment increased, but the authors cautioned that larger samples alone do not establish that the intervention works. They recommended a comparison group and independent replication before generalising the result. The purpose of the report was to describe the pilot, not to prove causation.`,subject,first,second,third};
}
export function readingFixture(topic:string,index:number,question:number):ReasoningFixture{
  const {subject,first,second,third}=readingPassage(topic,index);
  const prompt=`Study ${index} about ${subject}: `;
  const items:ReasoningFixture[]=[
    {content:prompt+"Which statement best captures the central claim?",answer:"The pilot is descriptive; stronger evidence is needed for causal conclusions.",options:["The pilot is descriptive; stronger evidence is needed for causal conclusions.","A larger sample establishes causation.","Replication is unnecessary.","Recruitment decreased."],solution:"The last two sentences explicitly limit the report to description and recommend further evidence."},
    numeric(prompt+"How many participants were recorded in the first phase?",first,`The passage explicitly states ${first}.`),
    numeric(prompt+"How many participants were recorded in the second phase?",second,`The passage explicitly states ${second}.`),
    numeric(prompt+"How many participants were recorded in the third phase?",third,`The passage explicitly states ${third}.`),
    {content:prompt+"Which action would the authors support?",answer:"Use a comparison group and replicate independently.",options:["Use a comparison group and replicate independently.","Discard all descriptive data.","Declare the intervention proven.","Reduce the sample solely to establish causation."],solution:"The authors explicitly recommend comparison and replication."},
    {content:prompt+"What is the function of the word 'but'?",answer:"It introduces a qualification to the recruitment observation.",options:["It introduces a qualification to the recruitment observation.","It introduces a definition.","It proves causation.","It gives a chronological date."],solution:"The increase in recruitment is followed by a caution, so the conjunction signals contrast."},
    numeric(prompt+"How many more participants were recorded in the second phase than the first?",second-first,`Subtract ${first} from ${second} = ${second-first}.`),
    {content:prompt+"Which inference is NOT supported?",answer:"The intervention definitely caused the observed outcome.",options:["The intervention definitely caused the observed outcome.","Recruitment increased.","The report describes a pilot.","Independent replication is recommended."],solution:"The report explicitly does not prove causation; the other statements are supported."},
    {content:prompt+"Why does the passage recommend replication?",answer:"To obtain stronger evidence before generalising.",options:["To obtain stronger evidence before generalising.","To avoid all comparison groups.","To prove that participation decreased.","To remove the need for evidence."],solution:"The final sentences identify independent replication as a prerequisite to generalisation."},
    numeric(prompt+"Enter the number of participants in the final phase.",third,`The third and final phase recorded ${third} participants.`),
  ];
  return items[(question-1)%10];
}
export function verbalFixture(topic:string,index:number):ReasoningFixture{
  const context=`Library pilot ${index}`;
  if(topic==="Para Jumbles"){
    const content=`${context}. Arrange the numbered sentences in logical order. 1. The library first identified a shortage of study desks. 2. It then measured demand during peak hours. 3. Using those measurements, it added desks. 4. Finally, it reviewed the results. Enter the four-digit order.`;
    return {content,answer:"1234",options:["1234","2134","1324","1243"],solution:"First identifies the problem (1), then measures it (2), uses those measurements (3), and finally reviews the result (4)."};
  }
  if(topic==="Odd One Out"){
    return {content:`${context}. Which numbered sentence does not belong? 1. Staff counted occupied study desks. 2. Staff recorded peak study hours. 3. A distant volcano released ash. 4. Staff used the counts to plan additional desks. Enter the sentence number.`,answer:"3",options:["3","1","2","4"],solution:"Sentences 1, 2 and 4 concern library demand; sentence 3 is unrelated."};
  }
  const passage=`${context}: a library extended opening hours during exams. Visits increased, but staff could not separate the effect of the longer hours from the rise in exam demand.`;
  return {content:passage+" Which summary is best?",answer:"Visits rose after hours were extended, but causation remains uncertain.",options:["Visits rose after hours were extended, but causation remains uncertain.","Longer hours certainly caused every extra visit.","Visits fell during exams.","Exam demand was ruled out."],solution:"The passage reports an association and explicitly states that the effects could not be separated."};
}

/** Original, deterministic arithmetic fixtures. Not historical CAT questions. */
export type QuantFixture = { content: string; solution: string; answer: string; options: string[] };
function optionsFor(answer:number, delta:number):string[] {
  return [answer, answer+delta, answer+2*delta, answer+3*delta].map(String);
}
export function quantFixture(subtopicIndex:number, questionIndex:number):QuantFixture {
  if (!Number.isSafeInteger(subtopicIndex) || subtopicIndex<0 || subtopicIndex>100 || !Number.isSafeInteger(questionIndex) || questionIndex<1 || questionIndex>100) throw new Error("Invalid fixture index");
  const variant=subtopicIndex*100+questionIndex;
  if(questionIndex%3===0) {
    // Work backwards from non-negative integral populations and distinct rates.
    const males=100*(20+variant), females=100*(30+variant%27);
    const total=males+females, maleRate=5+variant%10, femaleRate=16+variant%10;
    const increase=(maleRate*males+femaleRate*females)/100;
    return {
      content:`A town has a population of ${total}. The male population increases by ${maleRate}% and the female population increases by ${femaleRate}%. The new total is ${total+increase}. Find the original male population.`,
      solution:`Let the original male population be M and female population be F. M + F = ${total}. The increase is ${increase}. Therefore ${maleRate}M + ${femaleRate}F = ${100*increase}. Substitute F = ${total} − M: ${femaleRate*total} − ${femaleRate-maleRate}M = ${100*increase}. Thus M = (${femaleRate*total} − ${100*increase}) / ${femaleRate-maleRate} = ${males}. Check: F = ${females}, and both increases sum to ${increase}.`,
      answer:String(males),options:optionsFor(males,100)
    };
  }
  if(questionIndex%3===1) {
    // Both speeds and the difference between journey times are specified.
    const speed=20+variant%71, faster=speed+10, minutes=5+Math.floor(variant/71);
    const distance=speed*faster*minutes/600;
    const answer=Math.round(distance*100)/100;
    const format=(v:number)=>String(Math.round(v*100)/100);
    return {
      content:`A vehicle travels the same route at ${speed} km/h and at ${faster} km/h. The faster journey takes ${minutes} minutes less. Find the distance in km, rounded to two decimal places if needed.`,
      solution:`Let distance be d km. The travel times are d/${speed} and d/${faster} hours. Their difference is ${minutes}/60 hours. So d(1/${speed} − 1/${faster}) = ${minutes}/60. Rearranging, d = (${speed} × ${faster} × ${minutes}) / (60 × 10) = ${format(distance)} km (rounded).`,
      answer:String(answer),options:[answer,answer+5,answer+10,answer+15].map(format)
    };
  }
  const terms=10+variant, answer=terms*(terms+1)/2;
  return {
    content:`Find the sum of the first ${terms} natural numbers: 1 + 2 + ... + ${terms}.`,
    solution:`Use S = n(n + 1)/2. Substituting n = ${terms}, S = ${terms} × ${terms+1} / 2 = ${answer}.`,
    answer:String(answer),options:optionsFor(answer,terms)
  };
}

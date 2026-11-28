import { test,expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
const isolated=process.env.CATPREP_ISOLATED_TEST_DB==="true"&&process.env.DATABASE_URL==="postgresql://catprep:catprep@localhost:5432/catprep?schema=public"&&process.env.DIRECT_URL===process.env.DATABASE_URL&&(!process.env.PLAYWRIGHT_BASE_URL||process.env.PLAYWRIGHT_BASE_URL==="http://localhost:3000");
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test.describe(`Exam recovery ${viewport.width}x${viewport.height}`,()=>{
    test.use({viewport});
    test("mock and PYQ answers survive refresh and produce one scored attempt",async({page,context},testInfo)=>{
      test.skip(!isolated,"Requires disposable localhost database");
      test.setTimeout(90000);
      const prisma=new PrismaClient(),unique=randomUUID(),email=`browser-${unique}@example.test`,password=randomUUID();
      const testId=`browser-test-${unique}`,paperId=`browser-paper-${unique}`,questionId=`browser-question-${unique}`,optionId=`browser-option-${unique}`;
      let userId:string|undefined;
      try{
        const owner=await prisma.user.create({data:{email,password:await bcrypt.hash(password,10),name:"Browser fixture"}});userId=owner.id;
        await prisma.question.create({data:{id:questionId,content:"What is 2 + 2?",type:"MCQ",difficulty:"EASY",solution:"4",options:{create:[{id:optionId,content:"Four",isCorrect:true},{content:"Five",isCorrect:false}]}}});
        await prisma.test.create({data:{id:testId,name:"Recovery fixture",type:"SECTION",category:"QUANT",duration:10,questions:{create:{questionId,order:1}}}});
        await prisma.catPyqPaper.create({data:{id:paperId,year:9996,slot:viewport.width===1440?1:2,title:"Recovery paper fixture",sections:{create:{section:"VARC",duration:40,orderIndex:0,questions:{create:{questionId,order:1}}}}}});
        await page.goto("/login");
        await page.getByLabel("Email Address").fill(email);await page.getByLabel("Password").fill(password);await page.getByRole("button",{name:/sign in/i}).click();
        await expect(page).toHaveURL(/\/dashboard/,{timeout:30000});
        await page.goto(`/mock-tests/${testId}`);
        await page.getByRole("button",{name:/start test/i}).click();
        // Select while disconnected, then reconnect and refresh.
        await context.setOffline(true);
        await page.getByRole("button",{name:"Four",exact:true}).click();
        await expect(page.getByRole("button",{name:"Four",exact:true})).toHaveClass(/border-indigo-600/);
        await expect.poll(()=>page.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith("catprep:mock:")).some(k=>sessionStorage.getItem(k)?.includes("selectedOptionId")))).toBe(true);
        await context.setOffline(false);
        await page.reload();
        await expect(page.getByRole("button",{name:"Four",exact:true})).toHaveClass(/border-indigo-600/,{timeout:30000});
        await page.screenshot({path:testInfo.outputPath("mock-restored.png"),fullPage:true});
        page.once("dialog",dialog=>dialog.accept());
        await page.getByRole("button",{name:"Submit Section"}).click();
        await expect(page).toHaveURL(/\/mock-tests\/result\//,{timeout:30000});
        await expect.poll(()=>prisma.attempt.count({where:{userId,testId,score:3}})).toBe(1);
        await page.goto(`/pyq/${paperId}/exam`);
        await page.getByRole("button",{name:/begin CAT/i}).click();
        await page.getByRole("button",{name:"Four",exact:true}).click();
        await expect(page.getByRole("button",{name:"Four",exact:true})).toHaveClass(/border-indigo-600/);
        const response=await page.waitForResponse(r=>r.request().method()==="PATCH"&&r.url().includes("/api/pyq/session/")&&r.ok(),{timeout:20000});
        expect(response.ok()).toBe(true);
        await page.reload();
        const begin=page.getByRole("button",{name:/begin CAT/i});
        await expect(begin.or(page.getByRole("button",{name:"Four",exact:true}))).toBeVisible({timeout:30000});
        if(await begin.isVisible())await begin.click();
        await expect(page.getByRole("button",{name:"Four",exact:true})).toHaveClass(/border-indigo-600/);
        await page.screenshot({path:testInfo.outputPath("pyq-restored.png"),fullPage:true});
        page.once("dialog",dialog=>dialog.accept());
        await page.getByRole("button",{name:"Submit Test"}).click();
        await expect(page).toHaveURL(/\/pyq\/.*\/analysis\//,{timeout:30000});
        await expect.poll(()=>prisma.attempt.count({where:{userId,catPyqPaperId:paperId,score:3}})).toBe(1);
      }finally{
        try{
          await context.setOffline(false);
          // Stop browser requests (including dashboard/navbar polling) before deleting fixtures.
          await context.close();
          if(userId){await prisma.attempt.deleteMany({where:{userId}});await prisma.achievement.deleteMany({where:{userId}});await prisma.dailyGoalProgress.deleteMany({where:{userId}});await prisma.userProgress.deleteMany({where:{userId}});await prisma.bookmark.deleteMany({where:{userId}});await prisma.user.delete({where:{id:userId}});}
          await prisma.catPyqPaper.deleteMany({where:{id:paperId}});await prisma.test.deleteMany({where:{id:testId}});await prisma.question.deleteMany({where:{id:questionId}});
        }finally{await prisma.$disconnect();}
      }
    });
  });
}

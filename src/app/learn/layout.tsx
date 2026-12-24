import {CurriculumProgressProvider} from "@/components/curriculum/CurriculumProgress";
export default function LearnLayout({children}:{children:React.ReactNode}){return <CurriculumProgressProvider>{children}</CurriculumProgressProvider>;}

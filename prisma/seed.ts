import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

// Demo Video URL (HLS Test Stream)
const DEMO_VIDEO_URL = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'

async function main() {
    console.log('🌱 Starting seed...')

    // 1. Clean up existing data (optional, but good for "reset")
    // Note: We use deleteMany to avoid cascading issues if not strict
    // but typically `migrate reset` handles truncation.

    // 2. Create Users
    const passwordHash = await hash('password123', 10)

    const admin = await prisma.user.upsert({
        where: { email: 'admin@example.com' },
        update: {},
        create: {
            email: 'admin@example.com',
            name: 'Admin User',
            role: 'admin',
            password: passwordHash,
        },
    })

    const user = await prisma.user.upsert({
        where: { email: 'demo@example.com' },
        update: {},
        create: {
            email: 'demo@example.com',
            name: 'Demo User',
            role: 'user',
            password: passwordHash,
        },
    })

    console.log('👤 Users created')

    // 3. Create Courses
    const coursesData = [
        {
            slug: 'nextjs-masterclass',
            title: 'Next.js App Router Masterclass',
            description: 'Master the new App Router, Server Components, and Server Actions.',
            price: 2999,
            chapters: [
                {
                    title: 'Introduction',
                    lessons: [
                        { title: 'Welcome to the Course', isFree: true },
                        { title: 'Project Setup', isFree: true },
                    ]
                },
                {
                    title: 'Routing & Navigation',
                    lessons: [
                        { title: 'File-based Routing', isFree: false },
                        { title: 'Dynamic Segments', isFree: false },
                        { title: 'Navigation & Link', isFree: false },
                    ]
                },
                {
                    title: 'Data Fetching',
                    lessons: [
                        { title: 'Server Components', isFree: false },
                        { title: 'Client Components', isFree: false },
                        { title: 'Suspense & Streaming', isFree: false },
                    ]
                }
            ]
        },
        {
            slug: 'react-fundamentals',
            title: 'React Fundamentals',
            description: 'Build a solid foundation with Components, Props, and State.',
            price: 0,
            chapters: [
                {
                    title: 'Basics',
                    lessons: [
                        { title: 'JSX & Elements', isFree: true },
                        { title: 'Components & Props', isFree: true },
                    ]
                },
                {
                    title: 'Interactivity',
                    lessons: [
                        { title: 'Event Handling', isFree: false },
                        { title: 'State (useState)', isFree: false },
                    ]
                }
            ]
        },
        {
            slug: 'modern-typescript',
            title: 'Modern TypeScript Patterns',
            description: 'Go beyond the basics with advanced types and patterns.',
            price: 3500,
            chapters: [
                {
                    title: 'Advanced Types',
                    lessons: [
                        { title: 'Generics Deep Dive', isFree: true },
                        { title: 'Utility Types', isFree: false },
                        { title: 'Infer & Conditional Types', isFree: false },
                    ]
                }
            ]
        }
    ]

    for (const data of coursesData) {
        // Create Course
        const course = await prisma.course.upsert({
            where: { slug: data.slug },
            update: {},
            create: {
                slug: data.slug,
                title: data.title,
                description: data.description,
                price: data.price,
                isPublished: true,
            }
        })

        // Create Chapters & Lessons linked to Video
        for (const [cIndex, chapterData] of data.chapters.entries()) {
            const chapter = await prisma.chapter.create({
                data: {
                    title: chapterData.title,
                    courseId: course.id,
                    orderIndex: cIndex,
                }
            })

            for (const [lIndex, lessonData] of chapterData.lessons.entries()) {
                const video = await prisma.video.create({
                    data: {
                        title: lessonData.title,
                        url: DEMO_VIDEO_URL,
                        courseId: course.id,
                        // Ensure video itself is marked free if the lesson is free
                        // This covers cases where the player checks the video record directly
                        isFree: lessonData.isFree
                    }
                })

                await prisma.lesson.create({
                    data: {
                        title: lessonData.title,
                        chapterId: chapter.id,
                        orderIndex: lIndex,
                        isFree: lessonData.isFree,
                        videoId: video.id, // Connect directly via FK
                        // Add some dummy objectives
                        objectives: {
                            create: [
                                { title: 'Understand the core concept', orderIndex: 0 },
                                { title: 'Apply it in practice', orderIndex: 1 },
                            ]
                        }
                    }
                })
            }
        }
        console.log(`📚 Created course: ${data.title}`)
    }

    console.log('✅ Seeding complete!')
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })

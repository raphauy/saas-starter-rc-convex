import { config } from 'dotenv'
config({ path: '.env.local' })

import { neonConfig } from '@neondatabase/serverless'
import ws from 'ws'
neonConfig.webSocketConstructor = ws

import { PrismaClient, Role, ClientRole } from '@prisma/client'
import { PrismaNeon } from '@prisma/adapter-neon'

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error('DATABASE_URL is not set')
}

const adapter = new PrismaNeon({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding database...')

  // Create superadmin user
  const superadmin = await prisma.user.upsert({
    where: { email: 'rapha.uy@rapha.uy' },
    update: {},
    create: {
      email: 'rapha.uy@rapha.uy',
      name: 'Raphael',
      role: Role.superadmin,
      isOnboarded: true,
    },
  })

  console.log(`✅ Created superadmin: ${superadmin.email}`)

  // Create demo client
  const demoClient = await prisma.client.upsert({
    where: { slug: 'demo' },
    update: {},
    create: {
      name: 'Demo Company',
      slug: 'demo',
      description: 'Cliente de prueba para desarrollo',
      isActive: true,
    },
  })

  console.log(`✅ Created client: ${demoClient.slug}`)

  // Assign superadmin as admin of the demo client
  await prisma.clientUser.upsert({
    where: {
      userId_clientId: {
        userId: superadmin.id,
        clientId: demoClient.id,
      },
    },
    update: {},
    create: {
      userId: superadmin.id,
      clientId: demoClient.id,
      role: ClientRole.admin,
    },
  })

  console.log(`✅ Assigned ${superadmin.email} as admin of ${demoClient.slug}`)

  console.log('🌱 Seeding complete!')
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

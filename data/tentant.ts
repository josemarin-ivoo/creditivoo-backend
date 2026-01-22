// id          Int      @id @default(autoincrement())
// name        String   @unique
// description String?
// createdAt   DateTime @default(now())
// updatedAt   DateTime @updatedAt

const tenant = [
    {
        name: 'Tenant 1',
        description: 'Description 1'
    },
    {
        name: 'Tenant 2',
        description: 'Description 2'
    },
    {
        name: 'Tenant 3',
        description: 'Description 3'
    }
]
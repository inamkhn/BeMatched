import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { ConfigModule } from '@nestjs/config';
import { WinstonModule } from 'nest-winston';
import { PrismaModule } from './prisma/prisma.module';
import { HealthResolver } from './common/resolvers/health.resolver';
import { validate } from './config/env.validation';
import { winstonConfig } from './config/winston.config';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            validate,
            envFilePath: '.env',
        }),
        WinstonModule.forRoot(winstonConfig),
        GraphQLModule.forRoot<ApolloDriverConfig>({
            driver: ApolloDriver,
            autoSchemaFile: 'schema.gql',
            playground: true,
            formatError: (error) => {
                return {
                    message: error.message,
                    code: error.extensions?.code,
                    locations: error.locations,
                    path: error.path,
                };
            },
        }),
        PrismaModule,
    ],
    providers: [HealthResolver],
})
export class AppModule { }

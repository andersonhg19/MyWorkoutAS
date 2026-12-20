// Con la CPU repartida (jest en paralelo en casa/CI), 1 s por defecto de waitFor/findBy no basta (auditoria OP-06).
// Va en setupFilesAfterEnv porque necesita `expect` ya definido.
import { configure } from '@testing-library/react-native'

configure({ asyncUtilTimeout: 5000 })

// Cada llamada a un mock guarda lo que recibió: media hora de cinta simulada dejaba más de 1,5 GB y tumbaba la corrida.
afterEach(() => jest.clearAllMocks())

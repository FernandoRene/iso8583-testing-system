<<<<<<< HEAD
**Proyecto:** Sistema Full Stack de Simulación y Testing ISO 8583  
**Estudiante:** Fernando Rene Llusco Blanco  


#### **Introducción**
Descripción del Sistema Full Stack de Simulación y Testing ISO 8583 orientado a reducir tiempos de validación de transacciones con tarjetas de débito en Banco Ganadero S.A.

#### **Objetivos del Proyecto**
- Desarrollar herramienta de testing automatizado para 7 tipos transaccionales
- Reducir tiempo de testing de 8-12 horas a 15-30 minutos (96% de mejora)
- Democratizar testing a 100% del equipo QA (20 analistas) vs 20% actual (3-4 especialistas)

#### **Lógica de la Arquitectura**
- **Frontend:** React 18 - Interfaz visual para configuración de transacciones
- **Backend:** Spring Boot 3.1 + Java 17 - Lógica de negocio y orquestación
- **Motor ISO 8583:** jPOS 2.1.8 - Construcción/parsing de mensajes binarios
- **Testing:** Cucumber + RestAssured + Allure - Framework de pruebas automatizadas
- **DevOps:** Docker Compose + GitHub Actions - Containerización y CI/CD

#### **Stack Tecnológico Detallado**

**Backend:**
- Spring Boot 3.1.x
- Java 17 LTS
- jPOS 2.1.8 (framework especializado ISO 8583)
- Maven 3.9+

**Frontend:**
- React 18.x (sin TypeScript)
- Axios para comunicación HTTP
- React Router para navegación


**Almacenamiento:**
- Archivos JSON para plantillas
- Logs estructurados con rotación diaria
- Sin base de datos relacional (justificado en documentación)

#### **Instrucciones de Instalación**
Ver sección completa en README.md principal del repositorio.


## 🔧 CÓMO CONFIGURAR EL REPOSITORIO PASO A PASO

### **PASO 1: Crear estructura local**

```bash
# Crear directorio principal
mkdir iso8583-testing-system
cd iso8583-testing-system

# Inicializar Git
git init

# Crear estructura de carpetas
mkdir -p backend/src/{main/{java,resources},test}
mkdir -p frontend/src
mkdir -p docs/{arquitectura,wireframes,monografia,sesiones}
mkdir -p testing/features
mkdir -p scripts
```

### **PASO 2: Copiar archivos de configuración**

```bash
# Copiar .gitignore a la raíz
cp [ruta-donde-descargaste]/.gitignore .

# Copiar .env.example del backend
cp [ruta]/backend.env.example backend/.env.example

# Copiar .env.example del frontend
cp [ruta]/frontend.env.example frontend/.env.example

# Copiar actividades de sesión 2
cp [ruta]/SESION_02_ACTIVIDADES.md docs/sesiones/
```


##	VERIFICACIÓN POST-SETUP

### **Test 1: Clonar el repo**

```bash
# En otra carpeta o máquina
git clone https://github.com/FernandoRene/iso8583-testing-system.git
cd iso8583-testing-system

# Verificar estructura
ls -la
# Debe mostrar: backend/, frontend/, docs/, .gitignore

# Verificar que NO hay dependencias
ls backend/target/
# Debe dar error "No such file or directory"

ls frontend/node_modules/
# Debe dar error "No such file or directory"
```


### **Test 2: Instalar dependencias**

```bash
# Backend
cd iso8583-backend
mvn clean install
# ✅ Debe descargar dependencias y compilar

# Frontend
cd ../iso8583-frontend
npm install
# ✅ Debe descargar node_modules
```

### **Test 3: Compilar los proyectos**

```bash
# Backend
cd iso8583-backend
mvn clean compile
# ✅ Debe terminar el build en Success

# Frontend
cd ../iso8583-frontend
npm npm run build
# ✅ Debe terminar el build sin errores
```

### **Test 4: Ejecutar los proyectos**

```bash
# Backend
cd iso8583-backend
mvn spring-boot:run
# ✅ Debe ejecutarse y mostrar las url

# Frontend
cd ../iso8583-frontend
npm npm run dev
# ✅ Debe ejecutarse y mostrar la URL de acceso
```
=======
# iso8583-testing-system
Project testing simulator messages iso 8583 full stack
>>>>>>> f9a47cf88680e194572c94907f7c2a168710a112

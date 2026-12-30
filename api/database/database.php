<?php

class database
{
    private $dbh;

    public function __construct($server, $user, $password, $database)
    {
        $this->dbh = new mysqli($server, $user, $password, $database);
    }

    public function getDatabaseConnection()
    {
        return $this->dbh;
    }
}
